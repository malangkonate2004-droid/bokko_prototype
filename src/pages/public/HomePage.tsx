import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Minus, Package, Search, Users } from 'lucide-react';
import { AxisMap } from '@/src/components/map/AxisMap';
import { TripTicketCard } from '@/src/components/trip/TripTicketCard';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input, Select } from '@/src/components/ui/Input';
import { POPULAR_AXES } from '@/src/config';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, getOffsetDateISO } from '@/src/lib/format';
import { calculateSeatPricing } from '@/src/lib/pricing';
import { useSettingsStore } from '@/src/store/useSettingsStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { CityZone } from '@/src/types';

const CITY_OPTIONS: CityZone[] = ['Dakar', 'Rufisque', 'Diamniadio', 'AIBD', 'Thiès'];

export function HomePage() {
  const navigate = useNavigate();
  const trips = useTripsStore((s) => s.trips);
  const settings = useSettingsStore((s) => s.settings);

  const todayISO = getOffsetDateISO(0);
  const [searchMode, setSearchMode] = useState<'trajet' | 'colis'>('trajet');
  const [fromCity, setFromCity] = useState<CityZone>('Dakar');
  const [toCity, setToCity] = useState<CityZone>('Thiès');
  const [date, setDate] = useState<string>(todayISO);
  const [seats, setSeats] = useState<string>('1');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      from: fromCity,
      to: toCity,
      date,
      seats,
      mode: searchMode,
    });
    navigate(`/recherche?${params.toString()}`);
  };

  // Trajets du jour triés par heure
  const todayTrips = trips
    .filter((t) => t.status === 'scheduled' && t.date === todayISO)
    .sort((a, b) => a.departureTime.localeCompare(b.departureTime))
    .slice(0, 4);

  return (
    <div className="space-y-10">
      {/* Bloc principal orienté action, aligné à gauche */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2.5 max-w-xl">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Partez à l’heure, en sécurité, au prix juste.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Covoiturage à frais partagés et envoi de colis sur l’axe Dakar – Thiès – AIBD.
              Conducteurs vérifiés et tarif plafonné.
            </p>
          </div>

          <Card padding="md" className="border-slate-200">
            {/* Onglets Trajet / Colis */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit mb-4">
              <button
                type="button"
                onClick={() => setSearchMode('trajet')}
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  searchMode === 'trajet'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users size={16} strokeWidth={1.75} aria-hidden="true" />
                Trajet
              </button>
              <button
                type="button"
                onClick={() => setSearchMode('colis')}
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  searchMode === 'colis'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Package size={16} strokeWidth={1.75} aria-hidden="true" />
                Colis
              </button>
            </div>

            <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Select
                label="Départ"
                value={fromCity}
                onChange={(e) => setFromCity(e.target.value as CityZone)}
              >
                {CITY_OPTIONS.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>

              <Select
                label="Destination"
                value={toCity}
                onChange={(e) => setToCity(e.target.value as CityZone)}
              >
                {CITY_OPTIONS.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>

              <Input
                label="Date"
                type="date"
                min={todayISO}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />

              {searchMode === 'trajet' ? (
                <Select
                  label="Nombre de places"
                  value={seats}
                  onChange={(e) => setSeats(e.target.value)}
                >
                  <option value="1">1 passager</option>
                  <option value="2">2 passagers</option>
                  <option value="3">3 passagers</option>
                </Select>
              ) : (
                <div className="flex flex-col justify-end">
                  <div className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center">
                    Tarif colis : 500 F (petit), 1 000 F (moyen), 1 500 F (grand).
                  </div>
                </div>
              )}

              <div className="sm:col-span-2 pt-1">
                <Button type="submit" variant="primary" size="lg" fullWidth>
                  <Search size={18} strokeWidth={1.75} aria-hidden="true" />
                  {searchMode === 'colis'
                    ? 'Trouver un conducteur pour mon colis'
                    : 'Rechercher un trajet'}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Colonne droite desktop : Schéma de l'axe et trajets populaires */}
        <div className="lg:col-span-5 space-y-4">
          <AxisMap compact />

          <Card padding="md">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Axes populaires · Tarifs indicatifs (3 places)
            </h2>
            <div className="divide-y divide-slate-100">
              {POPULAR_AXES.map((axis) => {
                const pricing = calculateSeatPricing(axis.fromCity, axis.toCity, 3, settings);
                return (
                  <Link
                    key={axis.label}
                    to={`/recherche?from=${encodeURIComponent(axis.fromCity)}&to=${encodeURIComponent(
                      axis.toCity
                    )}&date=${todayISO}`}
                    className="min-h-[44px] py-2.5 flex items-center justify-between gap-3 hover:text-primary transition-colors group"
                  >
                    <span className="text-sm font-medium text-slate-800 group-hover:text-primary">
                      {axis.label}
                    </span>
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary tabular-nums">
                      {formatCFA(pricing.seatPrice)}
                      <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>
      </section>

      {/* Trajets du jour juste en dessous */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Trajets disponibles aujourd’hui
            </h2>
            <p className="text-sm text-slate-600">
              Départ à heure fixe aux points de rencontre vérifiés.
            </p>
          </div>
          <Link
            to="/recherche"
            className="text-sm font-semibold text-primary hover:text-primary-hover inline-flex items-center gap-1.5"
          >
            Voir tous les trajets
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {todayTrips.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todayTrips.map((trip) => (
              <TripTicketCard key={trip.id} trip={trip} />
            ))}
          </div>
        ) : (
          <Card>
            <p className="text-sm text-slate-600">
              Aucun autre trajet prévu aujourd’hui. Consultez les prochains jours ou publiez une demande.
            </p>
          </Card>
        )}
      </section>

      {/* Pourquoi BOKKO : tableau comparatif sobre sur 4 lignes */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Pourquoi BOKKO</h2>
          <p className="text-sm text-slate-600">
            Comparaison directe avec les habitudes de trajet entre Dakar, l’AIBD et Thiès.
          </p>
        </div>

        <Card padding="none" className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-4">Critère</th>
                <th className="py-3.5 px-4 text-primary font-bold">BOKKO</th>
                <th className="py-3.5 px-4">Allô Dakar (informel)</th>
                <th className="py-3.5 px-4">Sept-places en gare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr>
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  Vérification du conducteur
                </td>
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  <span className="inline-flex items-center gap-1.5 text-primary">
                    <Check size={16} strokeWidth={2} aria-hidden="true" />
                    CNI, permis et carte grise contrôlés
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Minus size={14} strokeWidth={1.75} aria-hidden="true" />
                    Aucune vérification
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-600">Variable selon le véhicule</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-medium text-slate-900">Heure de départ</td>
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  Fixée à l’avance, au point de rencontre
                </td>
                <td className="py-3.5 px-4 text-slate-600">Dépend des disponibilités</td>
                <td className="py-3.5 px-4 text-slate-600">Attente que les 7 places soient pleines</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-medium text-slate-900">Paiement</td>
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  Wave / Orange Money bloqué jusqu’à l’arrivée
                </td>
                <td className="py-3.5 px-4 text-slate-600">Espèces sans garantie</td>
                <td className="py-3.5 px-4 text-slate-600">Espèces au départ</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-medium text-slate-900">Prix</td>
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  Calculé au coût réel, sans négociation
                </td>
                <td className="py-3.5 px-4 text-slate-600">Fixé au gré du conducteur</td>
                <td className="py-3.5 px-4 text-slate-600">Fixe mais confort réduit et bagages en sus</td>
              </tr>
            </tbody>
          </table>
        </Card>
      </section>

      {/* Comment ça marche : 3 étapes numérotées en texte simple */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="lg">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Comment ça marche · Côté passager
          </h2>
          <ol className="space-y-4 text-sm">
            <li className="flex gap-3">
              <span className="font-bold text-primary tabular-nums shrink-0">01.</span>
              <div>
                <p className="font-semibold text-slate-900">Choisissez votre point de rencontre</p>
                <p className="text-slate-600 mt-0.5">
                  Consultez l’heure exacte, la voiture, les avis et la note du conducteur.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-primary tabular-nums shrink-0">02.</span>
              <div>
                <p className="font-semibold text-slate-900">Payez en sécurité à l’avance</p>
                <p className="text-slate-600 mt-0.5">
                  Votre argent reste bloqué jusqu’à la fin du trajet. Remboursement intégral si le conducteur annule.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-primary tabular-nums shrink-0">03.</span>
              <div>
                <p className="font-semibold text-slate-900">Voyagez serein jusqu’à destination</p>
                <p className="text-slate-600 mt-0.5">
                  Partagez votre trajet avec un proche et notez le conducteur à l’arrivée.
                </p>
              </div>
            </li>
          </ol>
        </Card>

        <Card padding="lg">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Comment ça marche · Côté conducteur
          </h2>
          <ol className="space-y-4 text-sm">
            <li className="flex gap-3">
              <span className="font-bold text-primary tabular-nums shrink-0">01.</span>
              <div>
                <p className="font-semibold text-slate-900">Faites vérifier votre profil une seule fois</p>
                <p className="text-slate-600 mt-0.5">
                  Ajoutez votre CNI, permis et carte grise pour recevoir le badge Vérifié.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-primary tabular-nums shrink-0">02.</span>
              <div>
                <p className="font-semibold text-slate-900">Publiez votre trajet en 1 minute</p>
                <p className="text-slate-600 mt-0.5">
                  Le prix par place est calculé automatiquement pour partager carburant et péage.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-primary tabular-nums shrink-0">03.</span>
              <div>
                <p className="font-semibold text-slate-900">Recevez vos frais sur Wave ou Orange Money</p>
                <p className="text-slate-600 mt-0.5">
                  Validez la fin du trajet à l’arrivée pour déclencher votre versement.
                </p>
              </div>
            </li>
          </ol>
        </Card>
      </section>

      {/* Appel à l'action conducteur */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Vous faites ce trajet ? Partagez vos frais avec BOKKO.
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {MEETING_POINTS.length} points de rencontre disponibles sur l’axe Dakar – Thiès – AIBD.
          </p>
        </div>
        <Link to="/conducteur/publier" className="shrink-0">
          <Button variant="primary" size="lg">
            Publier un trajet
          </Button>
        </Link>
      </section>
    </div>
  );
}
