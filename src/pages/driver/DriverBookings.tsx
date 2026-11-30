import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { RatingDisplay } from '@/src/components/ui/Rating';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function DriverBookings() {
  const { users, currentUserId } = useAuthStore();
  const { trips, incrementSeats } = useTripsStore();
  const { bookings, acceptBookingByDriver, rejectBookingByDriver } = useBookingsStore();
  const showToast = useToastStore((s) => s.showToast);

  const myTripIds = new Set(
    trips.filter((t) => t.driverId === currentUserId).map((t) => t.id)
  );

  const received = bookings.filter(
    (b) => myTripIds.has(b.tripId) && b.paymentStatus !== 'unpaid'
  );

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-slate-900">
        Réservations reçues ({received.length})
      </h2>

      {received.length === 0 ? (
        <EmptyState
          title="Aucune réservation reçue"
          description="Les demandes de places et de colis sur vos trajets apparaissent ici."
        />
      ) : (
        <div className="space-y-3">
          {received.map((b) => {
            const trp = trips.find((t) => t.id === b.tripId);
            const pax = users.find((u) => u.id === b.passengerId);
            const fromPt = MEETING_POINTS.find((p) => p.id === trp?.fromPointId);
            const toPt = MEETING_POINTS.find((p) => p.id === trp?.toPointId);
            if (!trp || !pax || !fromPt || !toPt) return null;

            const driverShare = Math.max(0, b.totalAmount - b.serviceFee);

            return (
              <Card key={b.id} padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Avatar
                      firstName={pax.firstName}
                      lastName={pax.lastName}
                      imageDataUrl={pax.avatarDataUrl}
                      size="md"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {pax.firstName} {pax.lastName}
                        </span>
                        <RatingDisplay
                          value={pax.passengerRating}
                          count={pax.passengerTripsCount}
                        />
                        <Badge variant={b.kind === 'parcel' ? 'parcel' : 'neutral'}>
                          {b.kind === 'parcel'
                            ? `Colis (${b.parcelSize})`
                            : `${b.seatsCount} place${b.seatsCount > 1 ? 's' : ''}`}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {fromPt.shortName} → {toPt.shortName} · {formatFullDate(trp.date)} à{' '}
                        {formatTimeFr(trp.departureTime)}
                      </p>
                      {b.kind === 'parcel' && b.parcelDescription && (
                        <p className="text-xs text-slate-700 mt-1">
                          Contenu : {b.parcelDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right space-y-1">
                    <Badge
                      variant={
                        b.status === 'accepted' || b.status === 'completed'
                          ? 'primary'
                          : b.status === 'cancelled'
                          ? 'danger'
                          : 'neutral'
                      }
                    >
                      {b.status === 'pending_driver'
                        ? 'À confirmer'
                        : b.status === 'accepted'
                        ? 'Acceptée'
                        : b.status === 'completed'
                        ? 'Effectuée'
                        : 'Refusée / Annulée'}
                    </Badge>
                    <p className="text-sm font-bold text-primary tabular-nums">
                      +{formatCFA(driverShare)}
                    </p>
                  </div>
                </div>

                {b.status === 'pending_driver' && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        acceptBookingByDriver(b.id);
                        showToast(`Réservation de ${pax.firstName} acceptée.`);
                      }}
                    >
                      Accepter
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        rejectBookingByDriver(b.id);
                        if (b.kind === 'seat') incrementSeats(trp.id, b.seatsCount);
                        showToast(`Demande de ${pax.firstName} refusée (remboursée).`, 'info');
                      }}
                    >
                      Refuser
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
