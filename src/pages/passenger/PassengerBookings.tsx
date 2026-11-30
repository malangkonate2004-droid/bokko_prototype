import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Input, Textarea } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import { Tabs } from '@/src/components/ui/Tabs';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { calculatePassengerCancellationRefund } from '@/src/lib/pricing';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { Booking } from '@/src/types';

const statusLabels: Record<Booking['status'], string> = {
  pending_payment: 'Paiement en attente',
  pending_driver: 'En attente conducteur',
  accepted: 'Acceptée',
  completed: 'Effectuée',
  cancelled: 'Annulée',
  disputed: 'Litige',
};

export function PassengerBookings() {
  const navigate = useNavigate();
  const { users, currentUserId } = useAuthStore();
  const { bookings, cancelBookingByPassenger, createDispute } = useBookingsStore();
  const { trips, incrementSeats } = useTripsStore();
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<Booking | null>(null);
  const [disputeReason, setDisputeReason] = useState('Problème lors du trajet');
  const [disputeDetails, setDisputeDetails] = useState('');

  const myBookings = bookings.filter(
    (b) => b.passengerId === currentUserId && b.kind === 'seat'
  );

  const upcomingList = myBookings.filter(
    (b) => b.status === 'pending_payment' || b.status === 'pending_driver' || b.status === 'accepted'
  );
  const pastList = myBookings.filter(
    (b) => b.status === 'completed' || b.status === 'disputed'
  );
  const cancelledList = myBookings.filter((b) => b.status === 'cancelled');

  const activeList =
    tab === 'upcoming' ? upcomingList : tab === 'past' ? pastList : cancelledList;

  const cancelTrip = cancelTarget
    ? trips.find((t) => t.id === cancelTarget.tripId)
    : undefined;
  const cancelCalc =
    cancelTarget && cancelTrip
      ? calculatePassengerCancellationRefund(
          cancelTrip.date,
          cancelTrip.departureTime,
          cancelTarget.totalAmount,
          cancelTarget.serviceFee
        )
      : null;

  const confirmCancel = () => {
    if (!cancelTarget || !cancelTrip) return;
    const res = cancelBookingByPassenger(
      cancelTarget.id,
      cancelTrip.date,
      cancelTrip.departureTime
    );
    incrementSeats(cancelTrip.id, cancelTarget.seatsCount);
    setCancelTarget(null);
    showToast(
      res.refundedAmount > 0
        ? `Réservation annulée. Remboursement : ${formatCFA(res.refundedAmount)}.`
        : 'Réservation annulée.'
    );
  };

  const submitDispute = () => {
    if (!disputeTarget || !currentUserId || !disputeDetails.trim()) return;
    const trp = trips.find((t) => t.id === disputeTarget.tripId);
    if (!trp) return;
    createDispute({
      bookingId: disputeTarget.id,
      tripId: trp.id,
      reporterId: currentUserId,
      reportedUserId: trp.driverId,
      reason: disputeReason,
      details: disputeDetails.trim(),
    });
    setDisputeTarget(null);
    setDisputeDetails('');
    showToast('Litige enregistré. L’équipe modération va l’examiner.');
  };

  return (
    <div className="space-y-4">
      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'upcoming', label: 'À venir', count: upcomingList.length },
          { value: 'past', label: 'Passées', count: pastList.length },
          { value: 'cancelled', label: 'Annulées', count: cancelledList.length },
        ]}
      />

      {activeList.length === 0 ? (
        <EmptyState
          title="Aucune réservation dans cet onglet"
          description="Recherchez un trajet disponible sur l’axe Dakar – Thiès – AIBD pour réserver votre place."
          actionLabel="Rechercher un trajet"
          onAction={() => navigate('/recherche')}
        />
      ) : (
        <div className="space-y-3">
          {activeList.map((b) => {
            const trp = trips.find((t) => t.id === b.tripId);
            const drv = users.find((u) => u.id === trp?.driverId);
            const fromPt = MEETING_POINTS.find((p) => p.id === trp?.fromPointId);
            const toPt = MEETING_POINTS.find((p) => p.id === trp?.toPointId);
            if (!trp || !drv || !fromPt || !toPt) return null;

            return (
              <Card key={b.id} padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {b.code} · {formatFullDate(trp.date)} à {formatTimeFr(trp.departureTime)}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      {fromPt.shortName} → {toPt.shortName}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Conducteur : {drv.firstName} {drv.lastName}
                      {drv.vehicle && b.status === 'accepted'
                        ? ` · ${drv.vehicle.brand} ${drv.vehicle.model} (${drv.vehicle.plate})`
                        : ''}
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    <Badge
                      variant={
                        b.status === 'accepted' || b.status === 'completed'
                          ? 'primary'
                          : b.status === 'cancelled' || b.status === 'disputed'
                          ? 'danger'
                          : 'neutral'
                      }
                    >
                      {statusLabels[b.status]}
                    </Badge>
                    <p className="text-base font-bold text-slate-900 tabular-nums">
                      {formatCFA(b.totalAmount)}
                    </p>
                    {b.refundedAmount > 0 && (
                      <p className="text-xs text-primary tabular-nums">
                        Remboursé : {formatCFA(b.refundedAmount)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {b.status === 'pending_payment' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(`/paiement/${b.id}`)}
                    >
                      Finaliser le paiement
                    </Button>
                  )}
                  {(b.status === 'pending_payment' ||
                    b.status === 'pending_driver' ||
                    b.status === 'accepted') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCancelTarget(b)}
                    >
                      Annuler la réservation
                    </Button>
                  )}
                  {b.status === 'completed' && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate('/passager/avis')}
                      >
                        Noter le conducteur
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDisputeTarget(b)}
                      >
                        Signaler un litige
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modale confirmation annulation avec calcul de remboursement */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Confirmer l’annulation"
      >
        {cancelTarget && cancelCalc && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Montant payé</span>
                <span className="font-medium tabular-nums">
                  {formatCFA(cancelTarget.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  {cancelCalc.isLate
                    ? 'Pénalité (moins de 12 h avant départ : 50 % + frais)'
                    : 'Frais de service non remboursables'}
                </span>
                <span className="font-medium text-red-600 tabular-nums">
                  -{formatCFA(cancelCalc.penaltyAmount)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                <span>Montant remboursé</span>
                <span className="text-primary tabular-nums">
                  {formatCFA(cancelCalc.refundedAmount)}
                </span>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" fullWidth onClick={() => setCancelTarget(null)}>
                Garder ma place
              </Button>
              <Button variant="danger" fullWidth onClick={confirmCancel}>
                Confirmer l’annulation
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modale litige */}
      <Modal
        open={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title="Ouvrir un litige"
      >
        <div className="space-y-4">
          <Input
            label="Motif"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
          />
          <Textarea
            label="Description"
            placeholder="Décrivez le problème rencontré..."
            value={disputeDetails}
            onChange={(e) => setDisputeDetails(e.target.value)}
          />
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setDisputeTarget(null)}>
              Annuler
            </Button>
            <Button variant="danger" fullWidth onClick={submitDispute}>
              Envoyer le litige
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
