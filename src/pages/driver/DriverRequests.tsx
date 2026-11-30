import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Select, Textarea } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatFullDate, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { TripRequest } from '@/src/types';

const slotLabels = {
  matin: 'Matin (06 h – 12 h)',
  apres_midi: 'Après-midi (12 h – 18 h)',
  soir: 'Soir (18 h – 22 h)',
};

export function DriverRequests() {
  const navigate = useNavigate();
  const { users, currentUserId } = useAuthStore();
  const { requests, trips, proposeTripToRequest } = useTripsStore();
  const showToast = useToastStore((s) => s.showToast);

  const [selectedReq, setSelectedReq] = useState<TripRequest | null>(null);
  const [chosenTripId, setChosenTripId] = useState<string>('');
  const [message, setMessage] = useState<string>(
    'Bonjour, je fais cet axe à cette date et il me reste des places.'
  );

  const openRequests = requests.filter(
    (r) => r.status === 'open' && r.passengerId !== currentUserId
  );

  const myScheduledTrips = trips.filter(
    (t) => t.driverId === currentUserId && t.status === 'scheduled' && t.availableSeats > 0
  );

  const handleOpenPropose = (req: TripRequest) => {
    setSelectedReq(req);
    setChosenTripId(myScheduledTrips[0]?.id || '');
  };

  const handleSubmitProposal = () => {
    if (!selectedReq || !currentUserId || !chosenTripId) return;
    proposeTripToRequest(selectedReq.id, currentUserId, chosenTripId, message.trim());
    setSelectedReq(null);
    showToast('Proposition envoyée au passager.');
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-slate-900">
        Demandes de passagers ({openRequests.length})
      </h2>

      {openRequests.length === 0 ? (
        <EmptyState
          title="Aucune demande ouverte"
          description="Les demandes publiées par les passagers sur l’axe Dakar – Thiès – AIBD apparaissent ici."
        />
      ) : (
        <div className="space-y-3">
          {openRequests.map((req) => {
            const pax = users.find((u) => u.id === req.passengerId);
            const fromPt = MEETING_POINTS.find((p) => p.id === req.fromPointId);
            const toPt = MEETING_POINTS.find((p) => p.id === req.toPointId);
            if (!pax || !fromPt || !toPt) return null;

            const alreadyProposed = req.proposals.some((p) => p.driverId === currentUserId);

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
                    <p className="text-xs text-slate-600 mt-1">
                      Demandé par {pax.firstName} {pax.lastName}
                      {req.note ? ` · ${req.note}` : ''}
                    </p>
                  </div>

                  {alreadyProposed ? (
                    <Badge variant="primary">Proposition envoyée</Badge>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenPropose(req)}
                    >
                      Proposer mon trajet
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedReq)}
        onClose={() => setSelectedReq(null)}
        title="Proposer mon trajet"
      >
        {myScheduledTrips.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Vous n’avez aucun trajet programmé avec des places disponibles. Publiez d’abord un trajet.
            </p>
            <Button
              variant="primary"
              fullWidth
              onClick={() => navigate('/conducteur/publier')}
            >
              Publier un trajet
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Select
              label="Sélectionner votre trajet"
              value={chosenTripId}
              onChange={(e) => setChosenTripId(e.target.value)}
            >
              {myScheduledTrips.map((t) => {
                const f = MEETING_POINTS.find((p) => p.id === t.fromPointId);
                const to = MEETING_POINTS.find((p) => p.id === t.toPointId);
                return (
                  <option key={t.id} value={t.id}>
                    {formatFullDate(t.date)} {formatTimeFr(t.departureTime)} · {f?.shortName} →{' '}
                    {to?.shortName} ({t.availableSeats} pl.)
                  </option>
                );
              })}
            </Select>
            <Textarea
              label="Message au passager"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="flex gap-3">
              <Button variant="outline" fullWidth onClick={() => setSelectedReq(null)}>
                Annuler
              </Button>
              <Button variant="primary" fullWidth onClick={handleSubmitProposal}>
                Envoyer la proposition
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
