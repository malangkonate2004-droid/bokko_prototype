import { Link } from 'react-router-dom';
import { Briefcase, Lock, Package, Repeat, Users } from 'lucide-react';
import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { RatingDisplay } from '@/src/components/ui/Rating';
import { MEETING_POINTS } from '@/src/data/seed';
import {
  calculateArrivalTime,
  formatCFA,
  formatTimeFr,
  formatTripDate,
} from '@/src/lib/format';
import { calculateSeatPricing } from '@/src/lib/pricing';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useSettingsStore } from '@/src/store/useSettingsStore';
import { Trip } from '@/src/types';

interface TripTicketCardProps {
  trip: Trip;
}

const luggageLabels = {
  aucun: 'Sans bagage',
  petit: 'Petit sac',
  moyen: 'Bagage moyen',
  grand: 'Grande valise',
};

export function TripTicketCard({ trip }: TripTicketCardProps) {
  const users = useAuthStore((s) => s.users);
  const currentUserId = useAuthStore((s) => s.currentUserId);
  const settings = useSettingsStore((s) => s.settings);

  const driver = users.find((u) => u.id === trip.driverId);
  const currentUser = users.find((u) => u.id === currentUserId);
  const fromPt = MEETING_POINTS.find((p) => p.id === trip.fromPointId);
  const toPt = MEETING_POINTS.find((p) => p.id === trip.toPointId);

  if (!driver || !fromPt || !toPt) return null;

  const pricing = calculateSeatPricing(fromPt.city, toPt.city, trip.totalSeats, settings);
  const arrivalTime = calculateArrivalTime(trip.departureTime, trip.estimatedDurationMin);
  const isFull = trip.availableSeats === 0;
  const blockedForMale = trip.womenOnly && currentUser?.gender === 'M';

  return (
    <Link
      to={`/trajet/${trip.id}`}
      className={`block rounded-2xl border transition-colors duration-150 ${
        blockedForMale
          ? 'bg-slate-50 border-slate-200 opacity-65 hover:opacity-80'
          : 'bg-white border-slate-200 hover:border-primary'
      }`}
    >
      <div className="p-4 sm:p-5">
        {/* En-tête billet : date, horaires et prix */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{formatTripDate(trip.date)}</span>
              <span aria-hidden="true">·</span>
              <span>Durée env. {trip.estimatedDurationMin} min</span>
              {trip.isRegular && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Repeat size={12} strokeWidth={1.75} aria-hidden="true" />
                    Régulier
                  </span>
                </>
              )}
            </div>

            {/* Ligne verticale départ / arrivée */}
            <div className="mt-3 flex items-stretch gap-3">
              <div className="flex flex-col items-center pt-1.5 pb-1 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-primary border-2 border-white ring-1 ring-primary" />
                <span className="w-px flex-1 bg-slate-300 my-1" />
                <span className="w-2.5 h-2.5 rounded-full bg-accent border-2 border-white ring-1 ring-accent-text" />
              </div>

              <div className="flex flex-col justify-between gap-2.5 min-w-0 flex-1">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <span className="text-lg font-bold text-slate-900 tabular-nums shrink-0">
                    {formatTimeFr(trip.departureTime)}
                  </span>
                  <span className="text-sm font-medium text-slate-800 truncate">
                    {fromPt.name}
                  </span>
                </div>
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <span className="text-sm font-semibold text-slate-600 tabular-nums shrink-0">
                    {formatTimeFr(arrivalTime)}
                  </span>
                  <span className="text-sm text-slate-700 truncate">{toPt.name}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Prix par place */}
          <div className="text-right shrink-0">
            <p className="text-xl font-bold text-primary tabular-nums">
              {formatCFA(pricing.seatPrice)}
            </p>
            <p className="text-xs text-slate-500">par place</p>
            <p className="mt-1 text-xs font-medium tabular-nums text-slate-700">
              {isFull ? (
                <span className="text-red-600 font-semibold">Complet</span>
              ) : (
                `${trip.availableSeats} place${trip.availableSeats > 1 ? 's' : ''} restante${
                  trip.availableSeats > 1 ? 's' : ''
                }`
              )}
            </p>
          </div>
        </div>

        {/* Séparateur pointillé façon titre de transport */}
        <div className="my-3.5 border-t border-dashed border-slate-200" />

        {/* Conducteur + options */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              firstName={driver.firstName}
              lastName={driver.lastName}
              imageDataUrl={driver.avatarDataUrl}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 truncate">
                  {driver.firstName} {driver.lastName.charAt(0)}.
                </span>
                {driver.isVerifiedDriver && <Badge variant="verified">Vérifié</Badge>}
                <RatingDisplay value={driver.driverRating} count={driver.driverTripsCount} />
              </div>
              {driver.vehicle && (
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {driver.vehicle.brand} {driver.vehicle.model} · {driver.vehicle.color}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-slate-600 px-2 py-1 rounded-md bg-slate-100">
              <Briefcase size={13} strokeWidth={1.75} aria-hidden="true" />
              {luggageLabels[trip.luggagePolicy]}
            </span>
            {trip.acceptsParcels && (
              <Badge variant="parcel">
                <Package size={13} strokeWidth={1.75} aria-hidden="true" />
                Colis accepté
              </Badge>
            )}
            {trip.womenOnly && (
              <Badge variant="women">
                <Users size={13} strokeWidth={1.75} aria-hidden="true" />
                Femmes uniquement
              </Badge>
            )}
          </div>
        </div>

        {blockedForMale && (
          <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center gap-2 text-xs font-medium text-slate-700">
            <Lock size={14} strokeWidth={1.75} className="shrink-0 text-slate-500" />
            <span>
              Trajet réservé aux passagères. Non réservable avec un profil masculin.
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
