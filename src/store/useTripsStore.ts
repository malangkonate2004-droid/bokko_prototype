import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MAX_TRIPS_PER_DAY_PER_DRIVER, STORAGE_KEYS } from '@/src/config';
import { createSeedRequests, createSeedReviews, createSeedTrips } from '@/src/data/seed';
import { Review, Trip, TripRequest } from '@/src/types';

interface TripsState {
  trips: Trip[];
  requests: TripRequest[];
  reviews: Review[];
  canPublishOnDate: (driverId: string, date: string, excludeTripId?: string) => boolean;
  countTripsOnDate: (driverId: string, date: string) => number;
  addTrip: (trip: Omit<Trip, 'id' | 'createdAt' | 'status'>) => Trip;
  updateTrip: (tripId: string, patch: Partial<Trip>) => void;
  decrementSeats: (tripId: string, count: number) => void;
  incrementSeats: (tripId: string, count: number) => void;
  cancelTripByDriver: (tripId: string) => void;
  completeTrip: (tripId: string) => void;
  duplicateTrip: (tripId: string, newDate: string) => Trip | null;
  addRequest: (req: Omit<TripRequest, 'id' | 'createdAt' | 'status' | 'proposals'>) => TripRequest;
  proposeTripToRequest: (requestId: string, driverId: string, tripId: string, message: string) => void;
  markProposalAccepted: (requestId: string, proposalId: string) => void;
  addReview: (review: Omit<Review, 'id' | 'createdAt'>) => Review;
  resetTrips: () => void;
}

export const useTripsStore = create<TripsState>()(
  persist(
    (set, get) => ({
      trips: createSeedTrips(),
      requests: createSeedRequests(),
      reviews: createSeedReviews(),

      countTripsOnDate: (driverId, date) =>
        get().trips.filter(
          (t) => t.driverId === driverId && t.date === date && t.status !== 'cancelled'
        ).length,

      canPublishOnDate: (driverId, date, excludeTripId) => {
        const count = get().trips.filter(
          (t) =>
            t.driverId === driverId &&
            t.date === date &&
            t.status !== 'cancelled' &&
            t.id !== excludeTripId
        ).length;
        return count < MAX_TRIPS_PER_DAY_PER_DRIVER;
      },

      addTrip: (input) => {
        const newTrip: Trip = {
          ...input,
          id: `trp-${Date.now()}`,
          status: 'scheduled',
          createdAt: new Date().toISOString().slice(0, 10),
        };
        set((state) => ({ trips: [newTrip, ...state.trips] }));
        return newTrip;
      },

      updateTrip: (tripId, patch) => {
        set((state) => ({
          trips: state.trips.map((t) => (t.id === tripId ? { ...t, ...patch } : t)),
        }));
      },

      decrementSeats: (tripId, count) => {
        if (count <= 0) return;
        set((state) => ({
          trips: state.trips.map((t) =>
            t.id === tripId
              ? { ...t, availableSeats: Math.max(0, t.availableSeats - count) }
              : t
          ),
        }));
      },

      incrementSeats: (tripId, count) => {
        if (count <= 0) return;
        set((state) => ({
          trips: state.trips.map((t) =>
            t.id === tripId
              ? { ...t, availableSeats: Math.min(t.totalSeats, t.availableSeats + count) }
              : t
          ),
        }));
      },

      cancelTripByDriver: (tripId) => {
        set((state) => ({
          trips: state.trips.map((t) =>
            t.id === tripId ? { ...t, status: 'cancelled' } : t
          ),
        }));
      },

      completeTrip: (tripId) => {
        set((state) => ({
          trips: state.trips.map((t) =>
            t.id === tripId ? { ...t, status: 'completed' } : t
          ),
        }));
      },

      duplicateTrip: (tripId, newDate) => {
        const source = get().trips.find((t) => t.id === tripId);
        if (!source) return null;
        if (!get().canPublishOnDate(source.driverId, newDate)) return null;
        const copy: Trip = {
          ...source,
          id: `trp-${Date.now()}`,
          date: newDate,
          availableSeats: source.totalSeats,
          status: 'scheduled',
          createdAt: new Date().toISOString().slice(0, 10),
        };
        set((state) => ({ trips: [copy, ...state.trips] }));
        return copy;
      },

      addRequest: (req) => {
        const created: TripRequest = {
          ...req,
          id: `req-${Date.now()}`,
          status: 'open',
          proposals: [],
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ requests: [created, ...state.requests] }));
        return created;
      },

      proposeTripToRequest: (requestId, driverId, tripId, message) => {
        set((state) => ({
          requests: state.requests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  proposals: [
                    ...r.proposals,
                    {
                      id: `prop-${Date.now()}`,
                      driverId,
                      tripId,
                      message,
                      createdAt: new Date().toISOString(),
                      status: 'pending',
                    },
                  ],
                }
              : r
          ),
        }));
      },

      markProposalAccepted: (requestId, proposalId) => {
        set((state) => ({
          requests: state.requests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status: 'matched',
                  proposals: r.proposals.map((p) =>
                    p.id === proposalId ? { ...p, status: 'accepted' } : p
                  ),
                }
              : r
          ),
        }));
      },

      addReview: (review) => {
        const created: Review = {
          ...review,
          id: `rev-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ reviews: [created, ...state.reviews] }));
        return created;
      },

      resetTrips: () =>
        set({
          trips: createSeedTrips(),
          requests: createSeedRequests(),
          reviews: createSeedReviews(),
        }),
    }),
    { name: STORAGE_KEYS.TRIPS }
  )
);
