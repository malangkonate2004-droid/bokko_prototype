import { useNavigate } from 'react-router-dom';
import { CheckCircle2, PlusCircle, UserCheck, UserX } from 'lucide-react';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function DriverDashboard() {
  const navigate = useNavigate();
  const { users, currentUserId } = useAuthStore();
  const { trips, completeTrip } = useTripsStore();
  const { bookings, payments, markAttendance, completeBookingsForTrip } = useBookingsStore();
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = users.find((u) => u.id === currentUserId);
  if (!currentUser) return null;

  const myScheduledTrips = trips
    .filter((t) => t.driverId === currentUser.id && t.status === 'scheduled')
    .sort((a, b) =>
      `${a.date}T${a.departureTime}`.localeCompare(`${b.date}T${b.departureTime}`)
    );

  const nextTrip = myScheduledTrips[0];
  const nextFrom = MEETING_POINTS.find((p) => p.id === nextTrip?.fromPointId);
  const nextTo = MEETING_POINTS.find((p) => p.id === nextTrip?.toPointId);

  const nextTripBookings = nextTrip
    ? bookings.filter(
        (b) => b.tripId === nextTrip.id && b.status !== 'cancelled'
      )
    : [];
  const seatBookings = nextTripBookings.filter((b) => b.kind === 'seat');
  const parcelBookings = nextTripBookings.filter((b) => b.kind === 'parcel');

  const bookedSeats = nextTrip ? nextTrip.totalSeats - nextTrip.availableSeats : 0;
  const fillPercent = nextTrip
    ? Math.round((bookedSeats / Math.max(1, nextTrip.totalSeats)) * 100)
    : 0;

  // Montant bloqué sur tous mes trajets à venir
  const myTripIds = new Set(trips.filter((t) => t.driverId === currentUser.id).map((t) => t.id));
  const blockedAmount = bookings
    .filter((b) => myTripIds.has(b.tripId) && b.paymentStatus === 'escrow')
    .reduce((sum, b) => sum + Math.max(0, b.totalAmount - b.serviceFee), 0);

  const monthEarnings = payments
    .filter((p) => p.userId === currentUser.id && p.type === 'payout')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingDriverCount = bookings.filter(
    (b) => myTripIds.has(b.tripId) && b.status === 'pending_driver'
  ).length;

  const handleFinishTrip = () => {
    if (!nextTrip || !nextFrom || !nextTo) return;
    completeTrip(nextTrip.id);
    completeBookingsForTrip(
      nextTrip.id,
      currentUser.id,
      currentUser.payoutPhone || currentUser.phone,
      currentUser.payoutProvider || 'wave',
      `${nextFrom.city} → ${nextTo.city}`
    );
    showToast('Trajet terminé. Votre versement est enregistré.');
  };

  return (
    <div className="space-y-6">
      {/* Indicateurs clés */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card padding="md">
          <p className="text-xs text-slate-500">Montant bloqué en attente</p>
          <p className="text-xl font-bold text-primary tabular-nums mt-1">
            {formatCFA(blockedAmount)}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-slate-500">Revenus versés (mois)</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {formatCFA(monthEarnings)}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-slate-500">Demandes à valider</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {pendingDriverCount}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-slate-500">Colis à transporter</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {parcelBookings.length}
          </p>
        </Card>
      </div>

      {/* Prochain trajet + barre de remplissage + passagers du jour */}
      {nextTrip && nextFrom && nextTo ? (
        <Card padding="lg" className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Prochain départ · {formatFullDate(nextTrip.date)} à{' '}
                {formatTimeFr(nextTrip.departureTime)}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                {nextFrom.name} → {nextTo.name}
              </h2>
            </div>
            <Button variant="primary" size="sm" onClick={handleFinishTrip}>
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              Terminer le trajet
            </Button>
          </div>

          {/* Barre de progression des places réservées */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">Places réservées</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {bookedSeats} / {nextTrip.totalSeats}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>

          {/* Passagers du jour */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Passagers et colis du trajet ({nextTripBookings.length})
            </h3>
            {nextTripBookings.length === 0 ? (
              <p className="text-xs text-slate-500">
                Aucune réservation confirmée sur ce trajet pour l’instant.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {seatBookings.map((b) => {
                  const pax = users.find((u) => u.id === b.passengerId);
                  if (!pax) return null;
                  return (
                    <div
                      key={b.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {pax.firstName} {pax.lastName}
                          </span>
                          <Badge
                            variant={b.status === 'accepted' ? 'primary' : 'neutral'}
                          >
                            {b.status === 'accepted' ? 'Confirmé' : 'En attente'}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {pax.phone} · Prise en charge : {nextFrom.shortName} · {b.seatsCount} pl.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant={b.attendance === 'present' ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => {
                            markAttendance(b.id, 'present');
                            showToast(`${pax.firstName} marqué présent.`);
                          }}
                        >
                          <UserCheck size={14} strokeWidth={1.75} aria-hidden="true" />
                          Présent
                        </Button>
                        <Button
                          variant={b.attendance === 'absent' ? 'danger' : 'outline'}
                          size="sm"
                          onClick={() => {
                            markAttendance(b.id, 'absent');
                            showToast(
                              `${pax.firstName} marqué absent. Pénalité appliquée.`,
                              'error'
                            );
                          }}
                        >
                          <UserX size={14} strokeWidth={1.75} aria-hidden="true" />
                          Absent
                        </Button>
                      </div>
                    </div>
                  );
                })}

                {parcelBookings.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Colis {p.code} ({p.parcelSize})
                      </p>
                      <p className="text-xs text-slate-600">
                        Destinataire : {p.recipientName} ({p.recipientPhone})
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/conducteur/colis')}
                    >
                      Valider la remise
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      ) : (
        <EmptyState
          title="Aucun trajet programmé"
          description="Publiez votre prochain départ sur l’axe Dakar – Thiès – AIBD pour partager vos frais de carburant et de péage."
          actionLabel="Publier un trajet"
          onAction={() => navigate('/conducteur/publier')}
        />
      )}

      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={() => navigate('/conducteur/publier')}>
          <PlusCircle size={16} strokeWidth={1.75} aria-hidden="true" />
          Publier un nouveau trajet
        </Button>
        <Button variant="outline" onClick={() => navigate('/conducteur/reservations')}>
          Voir les réservations reçues ({pendingDriverCount})
        </Button>
      </div>
    </div>
  );
}
