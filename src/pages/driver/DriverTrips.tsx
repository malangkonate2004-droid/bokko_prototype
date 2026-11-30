import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Edit3, Trash2 } from 'lucide-react';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Modal } from '@/src/components/ui/Modal';
import { Tabs } from '@/src/components/ui/Tabs';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr, getOffsetDateISO } from '@/src/lib/format';
import { calculateSeatPricing } from '@/src/lib/pricing';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useSettingsStore } from '@/src/store/useSettingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { Trip } from '@/src/types';

export function DriverTrips() {
  const navigate = useNavigate();
  const { users, currentUserId } = useAuthStore();
  const { trips, cancelTripByDriver, duplicateTrip, completeTrip } = useTripsStore();
  const { refundAllForCancelledTrip, completeBookingsForTrip } = useBookingsStore();
  const settings = useSettingsStore((s) => s.settings);
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Trip | null>(null);

  const currentUser = users.find((u) => u.id === currentUserId);
  if (!currentUser) return null;

  const myTrips = trips.filter((t) => t.driverId === currentUser.id);
  const upcomingTrips = myTrips
    .filter((t) => t.status === 'scheduled')
    .sort((a, b) =>
      `${a.date}T${a.departureTime}`.localeCompare(`${b.date}T${b.departureTime}`)
    );
  const pastTrips = myTrips
    .filter((t) => t.status !== 'scheduled')
    .sort((a, b) => b.date.localeCompare(a.date));

  const list = tab === 'upcoming' ? upcomingTrips : pastTrips;

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    cancelTripByDriver(cancelTarget.id);
    const refundedCount = refundAllForCancelledTrip(cancelTarget.id);
    setCancelTarget(null);
    showToast(
      refundedCount > 0
        ? `Trajet annulé. ${refundedCount} passager(s) remboursé(s) intégralement.`
        : 'Trajet annulé.'
    );
  };

  const handleDuplicate = (trip: Trip) => {
    const tomorrow = getOffsetDateISO(1);
    const copied = duplicateTrip(trip.id, tomorrow);
    if (!copied) {
      showToast(
        `Limite de 2 trajets atteinte pour demain (${formatFullDate(tomorrow)}).`,
        'error'
      );
      return;
    }
    showToast(`Trajet dupliqué pour demain (${formatTimeFr(copied.departureTime)}).`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            { value: 'upcoming', label: 'À venir', count: upcomingTrips.length },
            { value: 'past', label: 'Passés / Annulés', count: pastTrips.length },
          ]}
        />
        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate('/conducteur/publier')}
        >
          Publier un trajet
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="Aucun trajet dans cet onglet"
          description="Publiez votre prochain trajet sur l’axe Dakar – Thiès – AIBD."
          actionLabel="Publier un trajet"
          onAction={() => navigate('/conducteur/publier')}
        />
      ) : (
        <div className="space-y-3">
          {list.map((trp) => {
            const fromPt = MEETING_POINTS.find((p) => p.id === trp.fromPointId);
            const toPt = MEETING_POINTS.find((p) => p.id === trp.toPointId);
            if (!fromPt || !toPt) return null;
            const pricing = calculateSeatPricing(
              fromPt.city,
              toPt.city,
              trp.totalSeats,
              settings
            );

            return (
              <Card key={trp.id} padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {formatFullDate(trp.date)} · Départ {formatTimeFr(trp.departureTime)}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      {fromPt.shortName} → {toPt.shortName}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 tabular-nums">
                      {trp.totalSeats - trp.availableSeats} / {trp.totalSeats} places réservées ·{' '}
                      {formatCFA(pricing.seatPrice)} / place
                    </p>
                  </div>

                  <Badge
                    variant={
                      trp.status === 'scheduled'
                        ? 'primary'
                        : trp.status === 'cancelled'
                        ? 'danger'
                        : 'neutral'
                    }
                  >
                    {trp.status === 'scheduled'
                      ? 'Programmé'
                      : trp.status === 'completed'
                      ? 'Terminé'
                      : 'Annulé'}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {trp.status === 'scheduled' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          completeTrip(trp.id);
                          completeBookingsForTrip(
                            trp.id,
                            currentUser.id,
                            currentUser.payoutPhone || currentUser.phone,
                            currentUser.payoutProvider || 'wave',
                            `${fromPt.city} → ${toPt.city}`
                          );
                          showToast('Trajet terminé. Versement déclenché.');
                        }}
                      >
                        Terminer le trajet
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/conducteur/publier?edit=${trp.id}`)}
                      >
                        <Edit3 size={14} strokeWidth={1.75} aria-hidden="true" />
                        Modifier
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCancelTarget(trp)}
                      >
                        <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                        Annuler
                      </Button>
                    </>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDuplicate(trp)}
                  >
                    <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                    Dupliquer pour demain
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Annuler ce trajet ?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700">
            Si vous annulez ce trajet, tous les passagers et expéditeurs de colis ayant déjà payé seront{' '}
            <span className="font-semibold text-slate-900">remboursés intégralement</span>, y compris les frais de service.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setCancelTarget(null)}>
              Conserver le trajet
            </Button>
            <Button variant="danger" fullWidth onClick={handleConfirmCancel}>
              Confirmer l’annulation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
