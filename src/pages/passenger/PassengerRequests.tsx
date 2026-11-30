import { useNavigate } from 'react-router-dom';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { MEETING_POINTS } from '@/src/data/seed';
import { calculateSeatPricing } from '@/src/lib/pricing';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useSettingsStore } from '@/src/store/useSettingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

const slotLabels = {
  matin: 'Matin (06 h – 12 h)',
  apres_midi: 'Après-midi (12 h – 18 h)',
  soir: 'Soir (18 h – 22 h)',
};

export function PassengerRequests() {
  const navigate = useNavigate();
  const { users, currentUserId } = useAuthStore();
  const { requests, trips, decrementSeats, markProposalAccepted } = useTripsStore();
  const createBooking = useBookingsStore((s) => s.createBooking);
  const settings = useSettingsStore((s) => s.settings);
  const showToast = useToastStore((s) => s.showToast);

  const myRequests = requests.filter((r) => r.passengerId === currentUserId);

  const handleAcceptProposal = (requestId: string, proposalId: string, tripId: string, seatsNeeded: number) => {
    if (!currentUserId) return;
    const trip = trips.find((t) => t.id === tripId);
    const fromPt = MEETING_POINTS.find((p) => p.id === trip?.fromPointId);
    const toPt = MEETING_POINTS.find((p) => p.id === trip?.toPointId);
    if (!trip || !fromPt || !toPt) return;

    if (trip.availableSeats < seatsNeeded) {
      showToast('Ce trajet n’a plus assez de places disponibles.', 'error');
      return;
    }

    const pricing = calculateSeatPricing(fromPt.city, toPt.city, trip.totalSeats, settings);
    const bkg = createBooking({
      tripId: trip.id,
      passengerId: currentUserId,
      kind: 'seat',
      seatsCount: seatsNeeded,
      seatUnitPrice: pricing.seatPrice,
      fuelShareTotal: pricing.fuelSharePerSeat * seatsNeeded,
      tollShareTotal: pricing.tollSharePerSeat * seatsNeeded,
      serviceFee: pricing.serviceFee,
      totalAmount: pricing.seatPrice * seatsNeeded + pricing.serviceFee,
    });
    decrementSeats(trip.id, seatsNeeded);
    markProposalAccepted(requestId, proposalId);
    showToast('Proposition acceptée. Finalisez le paiement.');
    navigate(`/paiement/${bkg.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900">Mes demandes de trajet</h2>
        <Button variant="primary" size="sm" onClick={() => navigate('/demande/nouvelle')}>
          Nouvelle demande
        </Button>
      </div>

      {myRequests.length === 0 ? (
        <EmptyState
          title="Aucune demande publiée"
          description="Si aucun horaire ne vous convient, publiez une demande pour recevoir des propositions de conducteurs."
          actionLabel="Publier une demande"
          onAction={() => navigate('/demande/nouvelle')}
        />
      ) : (
        <div className="space-y-4">
          {myRequests.map((req) => {
            const fromPt = MEETING_POINTS.find((p) => p.id === req.fromPointId);
            const toPt = MEETING_POINTS.find((p) => p.id === req.toPointId);
            if (!fromPt || !toPt) return null;

            return (
              <Card key={req.id} padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {formatFullDate(req.date)} · {slotLabels[req.timeSlot]} · {req.seatsNeeded} place
                      {req.seatsNeeded > 1 ? 's' : ''}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      {fromPt.shortName} → {toPt.shortName}
                    </h3>
                    {req.note && <p className="text-xs text-slate-600 mt-1">{req.note}</p>}
                  </div>
                  <Badge variant={req.status === 'matched' ? 'primary' : 'neutral'}>
                    {req.status === 'matched' ? 'Trajet trouvé' : 'Ouverte'}
                  </Badge>
                </div>

                {/* Propositions reçues */}
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Propositions de conducteurs ({req.proposals.length})
                  </p>
                  {req.proposals.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      En attente qu’un conducteur sur cet axe propose son trajet.
                    </p>
                  ) : (
                    req.proposals.map((prop) => {
                      const drv = users.find((u) => u.id === prop.driverId);
                      const propTrip = trips.find((t) => t.id === prop.tripId);
                      if (!drv || !propTrip) return null;

                      const pFrom = MEETING_POINTS.find((p) => p.id === propTrip.fromPointId);
                      const pTo = MEETING_POINTS.find((p) => p.id === propTrip.toPointId);
                      const pricing = calculateSeatPricing(
                        pFrom?.city || 'Dakar',
                        pTo?.city || 'Thiès',
                        propTrip.totalSeats,
                        settings
                      );

                      return (
                        <div
                          key={prop.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {drv.firstName} {drv.lastName} · Départ {formatTimeFr(propTrip.departureTime)}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">{prop.message}</p>
                            <p className="text-xs font-semibold text-primary mt-1 tabular-nums">
                              {formatCFA(pricing.seatPrice)} / place (+ {formatCFA(pricing.serviceFee)} frais)
                            </p>
                          </div>
                          {prop.status === 'pending' && req.status === 'open' ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                handleAcceptProposal(req.id, prop.id, propTrip.id, req.seatsNeeded)
                              }
                            >
                              Accepter et réserver
                            </Button>
                          ) : (
                            <Badge variant="primary">Acceptée</Badge>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
