import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { TripTicketCard } from '@/src/components/trip/TripTicketCard';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Select } from '@/src/components/ui/Input';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatTripDate, getOffsetDateISO } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { CityZone } from '@/src/types';

const CITY_FILTERS: Array<CityZone | ''> = ['', 'Dakar', 'Rufisque', 'Diamniadio', 'AIBD', 'Thiès'];

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const trips = useTripsStore((s) => s.trips);
  const users = useAuthStore((s) => s.users);

  const todayISO = getOffsetDateISO(0);
  const [fromCity, setFromCity] = useState<string>(searchParams.get('from') || '');
  const [toCity, setToCity] = useState<string>(searchParams.get('to') || '');
  const [selectedDate, setSelectedDate] = useState<string>(searchParams.get('date') || todayISO);
  const [minSeats, setMinSeats] = useState<number>(Number(searchParams.get('seats') || '1'));
  const [timeSlot, setTimeSlot] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [womenOnlyFilter, setWomenOnlyFilter] = useState<boolean>(false);
  const [parcelFilter, setParcelFilter] = useState<boolean>(
    searchParams.get('mode') === 'colis'
  );
  const [luggageFilter, setLuggageFilter] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<boolean>(false);
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const next7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => getOffsetDateISO(i)),
    []
  );

  const updateDate = (d: string) => {
    setSelectedDate(d);
    const next = new URLSearchParams(searchParams);
    next.set('date', d);
    setSearchParams(next, { replace: true });
  };

  const filteredTrips = useMemo(() => {
    return trips
      .filter((t) => {
        if (t.status !== 'scheduled') return false;
        if (selectedDate && t.date !== selectedDate) return false;

        const fromPt = MEETING_POINTS.find((p) => p.id === t.fromPointId);
        const toPt = MEETING_POINTS.find((p) => p.id === t.toPointId);
        if (!fromPt || !toPt) return false;

        if (fromCity && fromPt.city !== fromCity) return false;
        if (toCity && toPt.city !== toCity) return false;

        if (!parcelFilter && minSeats > 1 && t.availableSeats < minSeats) {
          // On garde quand même les trajets complets si minSeats === 1 pour afficher "Complet"
          return false;
        }

        if (timeSlot !== 'all') {
          const hour = Number(t.departureTime.split(':')[0]);
          if (timeSlot === 'morning' && (hour < 6 || hour >= 12)) return false;
          if (timeSlot === 'afternoon' && (hour < 12 || hour >= 18)) return false;
          if (timeSlot === 'evening' && hour < 18) return false;
        }

        if (womenOnlyFilter && !t.womenOnly) return false;
        if (parcelFilter && !t.acceptsParcels) return false;
        if (luggageFilter && (t.luggagePolicy === 'aucun' || t.luggagePolicy === 'petit'))
          return false;

        if (minRating) {
          const drv = users.find((u) => u.id === t.driverId);
          if (!drv || drv.driverRating < 4.5) return false;
        }

        return true;
      })
      .sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  }, [
    trips,
    selectedDate,
    fromCity,
    toCity,
    parcelFilter,
    minSeats,
    timeSlot,
    womenOnlyFilter,
    luggageFilter,
    minRating,
    users,
  ]);

  // Comptage par jour sur le ruban
  const countForDay = (d: string) =>
    trips.filter((t) => {
      if (t.status !== 'scheduled' || t.date !== d) return false;
      const fromPt = MEETING_POINTS.find((p) => p.id === t.fromPointId);
      const toPt = MEETING_POINTS.find((p) => p.id === t.toPointId);
      if (fromCity && fromPt?.city !== fromCity) return false;
      if (toCity && toPt?.city !== toCity) return false;
      return true;
    }).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            {fromCity || 'Toutes zones'} → {toCity || 'Toutes zones'}
          </h1>
          <p className="text-sm text-slate-600 tabular-nums">
            {filteredTrips.length} trajet{filteredTrips.length > 1 ? 's' : ''} trouvé
            {filteredTrips.length > 1 ? 's' : ''} · {formatTripDate(selectedDate)}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters((v) => !v)}
        >
          <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
          Filtres
        </Button>
      </div>

      {/* Barre de recherche rapide */}
      <Card padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Départ"
            value={fromCity}
            onChange={(e) => setFromCity(e.target.value)}
          >
            {CITY_FILTERS.map((c) => (
              <option key={c || 'all'} value={c}>
                {c || 'Toutes les villes'}
              </option>
            ))}
          </Select>

          <Select
            label="Destination"
            value={toCity}
            onChange={(e) => setToCity(e.target.value)}
          >
            {CITY_FILTERS.map((c) => (
              <option key={c || 'all'} value={c}>
                {c || 'Toutes les villes'}
              </option>
            ))}
          </Select>

          <Select
            label="Places"
            value={String(minSeats)}
            onChange={(e) => setMinSeats(Number(e.target.value))}
          >
            <option value="1">1 place</option>
            <option value="2">2 places</option>
            <option value="3">3 places</option>
          </Select>
        </div>
      </Card>

      {/* Ruban de dates sur les 7 prochains jours */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {next7Days.map((d) => {
          const active = d === selectedDate;
          const cnt = countForDay(d);
          return (
            <button
              key={d}
              type="button"
              onClick={() => updateDate(d)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span>{formatTripDate(d)}</span>
              <span
                className={`ml-1.5 tabular-nums ${
                  active ? 'text-white/90' : 'text-slate-400'
                }`}
              >
                ({cnt})
              </span>
            </button>
          );
        })}
      </div>

      {/* Panneau de filtres */}
      {showFilters && (
        <Card padding="md" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Tranche horaire"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value as typeof timeSlot)}
            >
              <option value="all">Toute la journée</option>
              <option value="morning">Matin (06 h – 12 h)</option>
              <option value="afternoon">Après-midi (12 h – 18 h)</option>
              <option value="evening">Soir (18 h – 22 h)</option>
            </Select>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setWomenOnlyFilter((v) => !v)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                womenOnlyFilter
                  ? 'bg-accent-light border-[#E6C255] text-accent-text'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Femmes uniquement
            </button>

            <button
              type="button"
              onClick={() => setParcelFilter((v) => !v)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                parcelFilter
                  ? 'bg-primary-light border-primary-border text-primary'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Colis accepté
            </button>

            <button
              type="button"
              onClick={() => setLuggageFilter((v) => !v)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                luggageFilter
                  ? 'bg-primary-light border-primary-border text-primary'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Bagage moyen ou grand
            </button>

            <button
              type="button"
              onClick={() => setMinRating((v) => !v)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                minRating
                  ? 'bg-primary-light border-primary-border text-primary'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Note 4,5+
            </button>
          </div>
        </Card>
      )}

      {/* Liste des résultats */}
      {filteredTrips.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTrips.map((trip) => (
            <TripTicketCard key={trip.id} trip={trip} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Aucun trajet pour l’instant"
          description="Aucun conducteur n’a encore publié ce trajet à cette date. Publiez votre demande pour être averti dès qu’un conducteur passe sur cet axe."
          actionLabel="Publier une demande"
          onAction={() =>
            navigate(
              `/demande/nouvelle?from=${encodeURIComponent(fromCity)}&to=${encodeURIComponent(
                toCity
              )}&date=${selectedDate}`
            )
          }
          secondaryAction={
            <Button
              variant="outline"
              onClick={() => {
                setFromCity('');
                setToCity('');
                setTimeSlot('all');
                setWomenOnlyFilter(false);
                setParcelFilter(false);
                setLuggageFilter(false);
                setMinRating(false);
              }}
            >
              Réinitialiser les filtres
            </Button>
          }
        />
      )}
    </div>
  );
}
