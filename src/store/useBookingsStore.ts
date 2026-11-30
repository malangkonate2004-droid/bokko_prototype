import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/src/config';
import {
  createSeedBookings,
  createSeedDisputes,
  createSeedMessages,
  createSeedPayments,
} from '@/src/data/seed';
import { calculatePassengerCancellationRefund } from '@/src/lib/pricing';
import { Booking, Dispute, Message, PaymentRecord } from '@/src/types';

interface BookingsState {
  bookings: Booking[];
  payments: PaymentRecord[];
  messages: Message[];
  disputes: Dispute[];

  createBooking: (
    input: Omit<
      Booking,
      | 'id'
      | 'code'
      | 'status'
      | 'paymentStatus'
      | 'refundedAmount'
      | 'penaltyAmount'
      | 'createdAt'
      | 'handoverCode'
      | 'parcelStatus'
    >
  ) => Booking;

  confirmPayment: (
    bookingId: string,
    provider: 'wave' | 'orange_money',
    phone: string,
    tripLabel: string
  ) => void;

  acceptBookingByDriver: (bookingId: string) => void;
  rejectBookingByDriver: (bookingId: string, driverPhone?: string) => void;
  cancelBookingByPassenger: (
    bookingId: string,
    tripDate: string,
    departureTime: string,
    reason?: string
  ) => { refundedAmount: number; penaltyAmount: number; isLate: boolean };

  refundAllForCancelledTrip: (tripId: string) => number;
  markAttendance: (bookingId: string, attendance: 'present' | 'absent') => void;
  completeBookingsForTrip: (tripId: string, driverId: string, driverPhone: string, provider: 'wave' | 'orange_money', tripLabel: string) => void;
  validateParcelHandover: (bookingId: string, code: string) => boolean;

  sendMessage: (input: Omit<Message, 'id' | 'createdAt'>) => Message;
  createDispute: (input: Omit<Dispute, 'id' | 'status' | 'createdAt'>) => Dispute;
  resolveDispute: (
    disputeId: string,
    action: 'refund' | 'close',
    resolutionNote: string
  ) => void;
  resetBookings: () => void;
}

const generateCode = () => `BK-${Math.floor(1000 + Math.random() * 9000)}`;
const generateHandover = () => String(Math.floor(1000 + Math.random() * 9000));

export const useBookingsStore = create<BookingsState>()(
  persist(
    (set, get) => ({
      bookings: createSeedBookings(),
      payments: createSeedPayments(),
      messages: createSeedMessages(),
      disputes: createSeedDisputes(),

      createBooking: (input) => {
        const isParcel = input.kind === 'parcel';
        const booking: Booking = {
          ...input,
          id: `bkg-${Date.now()}`,
          code: generateCode(),
          handoverCode: isParcel ? generateHandover() : undefined,
          parcelStatus: isParcel ? 'waiting' : undefined,
          status: 'pending_payment',
          paymentStatus: 'unpaid',
          refundedAmount: 0,
          penaltyAmount: 0,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ bookings: [booking, ...state.bookings] }));
        return booking;
      },

      confirmPayment: (bookingId, provider, phone, tripLabel) => {
        const bkg = get().bookings.find((b) => b.id === bookingId);
        if (!bkg) return;

        const payment: PaymentRecord = {
          id: `pay-${Date.now()}`,
          bookingId,
          userId: bkg.passengerId,
          type: 'payment',
          provider,
          phone,
          amount: bkg.totalAmount,
          status: 'escrow',
          label: `${bkg.kind === 'parcel' ? 'Colis' : 'Réservation'} ${bkg.code} (${tripLabel})`,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: 'pending_driver',
                  paymentStatus: 'escrow',
                  paymentProvider: provider,
                  paymentPhone: phone,
                }
              : b
          ),
          payments: [payment, ...state.payments],
        }));
      },

      acceptBookingByDriver: (bookingId) => {
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: 'accepted',
                  parcelStatus: b.kind === 'parcel' ? 'in_transit' : b.parcelStatus,
                }
              : b
          ),
        }));
      },

      rejectBookingByDriver: (bookingId) => {
        const bkg = get().bookings.find((b) => b.id === bookingId);
        if (!bkg) return;
        const refund: PaymentRecord | null =
          bkg.paymentStatus === 'escrow'
            ? {
                id: `pay-${Date.now()}`,
                bookingId,
                userId: bkg.passengerId,
                type: 'refund',
                provider: bkg.paymentProvider || 'wave',
                phone: bkg.paymentPhone || '+221 77 000 00 00',
                amount: bkg.totalAmount,
                status: 'refunded',
                label: `Remboursement intégral ${bkg.code} (refus conducteur)`,
                createdAt: new Date().toISOString(),
              }
            : null;

        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: 'cancelled',
                  paymentStatus: b.paymentStatus === 'escrow' ? 'refunded' : b.paymentStatus,
                  refundedAmount: b.paymentStatus === 'escrow' ? b.totalAmount : 0,
                  cancelledBy: 'driver',
                  cancellationReason: 'Demande déclinée par le conducteur.',
                }
              : b
          ),
          payments: refund ? [refund, ...state.payments] : state.payments,
        }));
      },

      cancelBookingByPassenger: (bookingId, tripDate, departureTime, reason) => {
        const bkg = get().bookings.find((b) => b.id === bookingId);
        if (!bkg) return { refundedAmount: 0, penaltyAmount: 0, isLate: false };

        if (bkg.paymentStatus === 'unpaid') {
          set((state) => ({
            bookings: state.bookings.map((b) =>
              b.id === bookingId
                ? {
                    ...b,
                    status: 'cancelled',
                    cancelledBy: 'passenger',
                    cancellationReason: reason || 'Annulation avant paiement.',
                  }
                : b
            ),
          }));
          return { refundedAmount: 0, penaltyAmount: 0, isLate: false };
        }

        const calc = calculatePassengerCancellationRefund(
          tripDate,
          departureTime,
          bkg.totalAmount,
          bkg.serviceFee
        );

        const refundRec: PaymentRecord = {
          id: `pay-${Date.now()}`,
          bookingId,
          userId: bkg.passengerId,
          type: 'refund',
          provider: bkg.paymentProvider || 'wave',
          phone: bkg.paymentPhone || '+221 77 000 00 00',
          amount: calc.refundedAmount,
          status: 'refunded',
          label: `Remboursement ${bkg.code}${calc.isLate ? ' (pénalité 50 %)' : ' (hors frais)'}`,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: 'cancelled',
                  paymentStatus: 'refunded',
                  refundedAmount: calc.refundedAmount,
                  penaltyAmount: calc.penaltyAmount,
                  cancelledBy: 'passenger',
                  cancellationReason: reason || 'Annulation par le passager.',
                }
              : b
          ),
          payments: [refundRec, ...state.payments],
        }));

        return calc;
      },

      refundAllForCancelledTrip: (tripId) => {
        const affected = get().bookings.filter(
          (b) => b.tripId === tripId && b.status !== 'cancelled' && b.status !== 'completed'
        );
        const newRefunds: PaymentRecord[] = affected
          .filter((b) => b.paymentStatus === 'escrow')
          .map((b, idx) => ({
            id: `pay-${Date.now()}-${idx}`,
            bookingId: b.id,
            userId: b.passengerId,
            type: 'refund',
            provider: b.paymentProvider || 'wave',
            phone: b.paymentPhone || '+221 77 000 00 00',
            amount: b.totalAmount,
            status: 'refunded',
            label: `Remboursement intégral ${b.code} (trajet annulé)`,
            createdAt: new Date().toISOString(),
          }));

        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.tripId === tripId && b.status !== 'cancelled' && b.status !== 'completed'
              ? {
                  ...b,
                  status: 'cancelled',
                  paymentStatus: b.paymentStatus === 'escrow' ? 'refunded' : b.paymentStatus,
                  refundedAmount: b.paymentStatus === 'escrow' ? b.totalAmount : 0,
                  cancelledBy: 'driver',
                  cancellationReason: 'Trajet annulé par le conducteur.',
                }
              : b
          ),
          payments: [...newRefunds, ...state.payments],
        }));

        return affected.length;
      },

      markAttendance: (bookingId, attendance) => {
        const bkg = get().bookings.find((b) => b.id === bookingId);
        if (!bkg) return;

        const isAbsent = attendance === 'absent';
        const penalty = isAbsent ? Math.max(0, bkg.totalAmount - bkg.serviceFee) : 0;

        const penaltyRecord: PaymentRecord | null = isAbsent
          ? {
              id: `pay-pen-${Date.now()}`,
              bookingId,
              userId: bkg.passengerId,
              type: 'penalty',
              provider: bkg.paymentProvider || 'wave',
              phone: bkg.paymentPhone || '+221 77 000 00 00',
              amount: penalty,
              status: 'completed',
              label: `Pénalité absence non signalée (${bkg.code})`,
              createdAt: new Date().toISOString(),
            }
          : null;

        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  attendance,
                  penaltyAmount: isAbsent ? penalty : 0,
                  paymentStatus: isAbsent ? 'penalized' : b.paymentStatus,
                }
              : b
          ),
          payments: penaltyRecord ? [penaltyRecord, ...state.payments] : state.payments,
        }));
      },

      completeBookingsForTrip: (tripId, driverId, driverPhone, provider, tripLabel) => {
        const activeBookings = get().bookings.filter(
          (b) => b.tripId === tripId && (b.status === 'accepted' || b.status === 'pending_driver')
        );

        let driverPayoutSum = 0;
        activeBookings.forEach((b) => {
          driverPayoutSum += Math.max(0, b.totalAmount - b.serviceFee);
        });

        const payoutRec: PaymentRecord | null =
          driverPayoutSum > 0
            ? {
                id: `pay-out-${Date.now()}`,
                bookingId: activeBookings[0]?.id || tripId,
                userId: driverId,
                type: 'payout',
                provider,
                phone: driverPhone,
                amount: driverPayoutSum,
                status: 'completed',
                label: `Versement conducteur (${tripLabel})`,
                createdAt: new Date().toISOString(),
              }
            : null;

        set((state) => ({
          bookings: state.bookings.map((b) => {
            if (b.tripId !== tripId) return b;
            if (b.status === 'accepted' || b.status === 'pending_driver') {
              return {
                ...b,
                status: 'completed',
                attendance: b.attendance || 'present',
                paymentStatus: b.attendance === 'absent' ? 'penalized' : 'released',
                parcelStatus: b.kind === 'parcel' ? 'delivered' : b.parcelStatus,
              };
            }
            return b;
          }),
          payments: payoutRec ? [payoutRec, ...state.payments] : state.payments,
        }));
      },

      validateParcelHandover: (bookingId, code) => {
        const bkg = get().bookings.find((b) => b.id === bookingId);
        if (!bkg || bkg.handoverCode !== code.trim()) {
          return false;
        }
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  parcelStatus: 'delivered',
                  status: 'completed',
                  paymentStatus: 'released',
                }
              : b
          ),
        }));
        return true;
      },

      sendMessage: (input) => {
        const msg: Message = {
          ...input,
          id: `msg-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ messages: [...state.messages, msg] }));
        return msg;
      },

      createDispute: (input) => {
        const d: Dispute = {
          ...input,
          id: `dsp-${Date.now()}`,
          status: 'open',
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          disputes: [d, ...state.disputes],
          bookings: state.bookings.map((b) =>
            b.id === input.bookingId ? { ...b, status: 'disputed' } : b
          ),
        }));
        return d;
      },

      resolveDispute: (disputeId, action, resolutionNote) => {
        const dispute = get().disputes.find((d) => d.id === disputeId);
        if (!dispute) return;

        const bkg = get().bookings.find((b) => b.id === dispute.bookingId);
        const refundRec: PaymentRecord | null =
          action === 'refund' && bkg
            ? {
                id: `pay-adm-${Date.now()}`,
                bookingId: bkg.id,
                userId: bkg.passengerId,
                type: 'refund',
                provider: bkg.paymentProvider || 'wave',
                phone: bkg.paymentPhone || '+221 77 000 00 00',
                amount: bkg.totalAmount,
                status: 'refunded',
                label: `Remboursement litige ${bkg.code}`,
                createdAt: new Date().toISOString(),
              }
            : null;

        set((state) => ({
          disputes: state.disputes.map((d) =>
            d.id === disputeId
              ? { ...d, status: 'resolved', resolutionNote }
              : d
          ),
          bookings:
            action === 'refund' && bkg
              ? state.bookings.map((b) =>
                  b.id === bkg.id
                    ? {
                        ...b,
                        status: 'cancelled',
                        paymentStatus: 'refunded',
                        refundedAmount: b.totalAmount,
                        cancelledBy: 'admin',
                        cancellationReason: resolutionNote,
                      }
                    : b
                )
              : state.bookings.map((b) =>
                  b.id === dispute.bookingId && b.status === 'disputed'
                    ? { ...b, status: 'completed' }
                    : b
                ),
          payments: refundRec ? [refundRec, ...state.payments] : state.payments,
        }));
      },

      resetBookings: () =>
        set({
          bookings: createSeedBookings(),
          payments: createSeedPayments(),
          messages: createSeedMessages(),
          disputes: createSeedDisputes(),
        }),
    }),
    { name: STORAGE_KEYS.BOOKINGS }
  )
);
