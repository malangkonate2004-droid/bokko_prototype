import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Car,
  Lock,
  Package,
  Repeat,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AxisMap } from '@/src/components/map/AxisMap';
import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Input, Select, Textarea } from '@/src/components/ui/Input';
import { RatingDisplay } from '@/src/components/ui/Rating';
import { MEETING_POINTS } from '@/src/data/seed';
import {
  calculateArrivalTime,
  formatCFA,
  formatFullDate,
  formatTimeFr,
  maskPlate,
} from '@/src/lib/format';
import { calculateParcelPricing, calculateSeatPricing } from '@/src/lib/pricing';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useSettingsStore } from '@/src/store/useSettingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { ParcelSize } from '@/src/types';

const luggageDescriptions = {
  aucun: 'Aucun bagage volumineux (sac à main uniquement)',
  petit: 'Petit sac ou sac à dos accepté',
  moyen: 'Valise cabine ou sac de voyage accepté',
  grand: 'Grande valise soute acceptée',
};

export function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const trips = useTripsStore((s) => s.trips);
  const reviews = useTripsStore((s) => s.reviews);
  const decrementSeats = useTripsStore((s) => s.decrementSeats);
  const users = useAuthStore((s) => s.users);
  const currentUserId = useAuthStore((s) => s.currentUserId);
  const settings = useSettingsStore((s) => s.settings);
  const createBooking = useBookingsStore((s) => s.createBooking);
  const showToast = useToastStore((s) => s.showToast);

  const trip = trips.find((t) => t.id === id);
  const driver = users.find((u) => u.id === trip?.driverId);
  const currentUser = users.find((u) => u.id === currentUserId);
  const fromPt = MEETING_POINTS.find((p) => p.id === trip?.fromPointId);
  const toPt = MEETING_POINTS.find((p) => p.id === trip?.toPointId);

  const [mode, setMode] = useState<'seat' | 'parcel'>('seat');
  const [seatsCount, setSeatsCount] = useState<number>(1);
  const [parcelSize, setParcelSize] = useState<ParcelSize>('moyen');
  const [parcelDescription, setParcelDescription] = useState<string>('');
  const [parcelWeightKg, setParcelWeightKg] = useState<string>('3');
  const [recipientName, setRecipientName] = useState<string>('');
  const [recipientPhone, setRecipientPhone] = useState<string>('+221 77 ');
  const [formError, setFormError] = useState<string>('');

  if (!trip || !driver || !fromPt || !toPt) {
    return (
      <EmptyState
        title="Trajet introuvable"
        description="Ce trajet n'existe plus ou a été supprimé."
        actionLabel="Rechercher un trajet"
        onAction={() => navigate('/recherche')}
      />
    );
  }

  const pricing = calculateSeatPricing(fromPt.city, toPt.city, trip.totalSeats, settings);
  const parcelPricing = calculateParcelPricing(parcelSize, settings);
  const arrivalTime = calculateArrivalTime(trip.departureTime, trip.estimatedDurationMin);

  const driverReviews = reviews.filter(
    (r) => r.targetId === driver.id && r.targetRole === 'driver'
  );

  const isOwnTrip = currentUser?.id === driver.id;
  const blockedForMale = trip.womenOnly && currentUser?.gender === 'M';
  const isFull = trip.availableSeats === 0;

  const seatTotalAmount = pricing.seatPrice * seatsCount + pricing.serviceFee;
  const fuelTotal = pricing.fuelSharePerSeat * seatsCount;
  const tollTotal = pricing.tollSharePerSeat * seatsCount;

  const handleReserve = () => {
    setFormError('');

    if (!currentUser) {
      showToast('Connectez-vous pour réserver ce trajet.', 'info');
      navigate(`/connexion?redirect=/trajet/${trip.id}`);
      return;
    }

    if (isOwnTrip) {
      setFormError('Vous ne pouvez pas réserver votre propre trajet.');
      return;
    }

    if (mode === 'seat') {
      if (blockedForMale) {
        setFormError('Ce trajet est réservé aux passagères.');
        return;
      }
      if (isFull || seatsCount > trip.availableSeats) {
        setFormError('Il n’y a plus assez de places disponibles.');
        return;
      }

      const bkg = createBooking({
        tripId: trip.id,
        passengerId: currentUser.id,
        kind: 'seat',
        seatsCount,
        seatUnitPrice: pricing.seatPrice,
        fuelShareTotal: fuelTotal,
        tollShareTotal: tollTotal,
        serviceFee: pricing.serviceFee,
        totalAmount: seatTotalAmount,
      });
      decrementSeats(trip.id, seatsCount);
      navigate(`/paiement/${bkg.id}`);
      return;
    }

    // Mode colis
    if (!trip.acceptsParcels) {
      setFormError('Ce conducteur n’accepte pas les colis sur ce trajet.');
      return;
    }
    if (!parcelDescription.trim() || !recipientName.trim() || recipientPhone.trim().length < 9) {
      setFormError('Renseignez la description du colis, le nom et le téléphone du destinataire.');
      return;
    }

    const bkg = createBooking({
      tripId: trip.id,
      passengerId: currentUser.id,
      kind: 'parcel',
      seatsCount: 0,
      parcelSize,
      parcelDescription: parcelDescription.trim(),
      parcelWeightKg: Number(parcelWeightKg) || 2,
      recipientName: recipientName.trim(),
      recipientPhone: recipientPhone.trim(),
      seatUnitPrice: parcelPricing.basePrice,
      fuelShareTotal: parcelPricing.basePrice,
      tollShareTotal: 0,
      serviceFee: parcelPricing.serviceFee,
      totalAmount: parcelPricing.total,
    });
    navigate(`/paiement/${bkg.id}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/recherche"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Retour aux résultats
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne gauche : itinéraire, carte SVG, conducteur, avis */}
        <div className="lg:col-span-7 space-y-5">
          <Card padding="lg">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {formatFullDate(trip.date)}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                  {fromPt.city} → {toPt.city}
                </h1>
              </div>
              <div className="text-right">
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  {isFull
                    ? 'Complet'
                    : `${trip.availableSeats} place${trip.availableSeats > 1 ? 's' : ''} libre${
                        trip.availableSeats > 1 ? 's' : ''
                      }`}
                </span>
                <p className="text-xs text-slate-500 tabular-nums">
                  {pricing.distanceKm} km · env. {trip.estimatedDurationMin} min
                </p>
              </div>
            </div>

            <div className="py-5 flex items-stretch gap-3.5">
              <div className="flex flex-col items-center pt-1.5 pb-1.5 shrink-0">
                <span className="w-3 h-3 rounded-full bg-primary border-2 border-white ring-1 ring-primary" />
                <span className="w-px flex-1 bg-slate-300 my-1.5" />
                <span className="w-3 h-3 rounded-full bg-accent border-2 border-white ring-1 ring-accent-text" />
              </div>
              <div className="flex flex-col justify-between gap-5 flex-1">
                <div>
                  <p className="text-lg font-bold text-slate-900 tabular-nums">
                    {formatTimeFr(trip.departureTime)}
                  </p>
                  <p className="text-sm font-medium text-slate-800">{fromPt.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Point de prise en charge</p>
                </div>
                <div>
                  <p className="text-base font-semibold text-slate-700 tabular-nums">
                    {formatTimeFr(arrivalTime)} (estimée)
                  </p>
                  <p className="text-sm font-medium text-slate-800">{toPt.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Point de dépose</p>
                </div>
              </div>
            </div>

            {/* Règles du conducteur */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <Briefcase size={16} strokeWidth={1.75} className="text-slate-500 shrink-0" />
                <span>{luggageDescriptions[trip.luggagePolicy]}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Package size={16} strokeWidth={1.75} className="text-slate-500 shrink-0" />
                <span>
                  {trip.acceptsParcels
                    ? 'Colis acceptés sur ce trajet (remise sécurisée par code)'
                    : 'Pas de transport de colis sur ce trajet'}
                </span>
              </div>
              {trip.womenOnly && (
                <div className="flex items-center gap-2.5 text-accent-text font-medium">
                  <Users size={16} strokeWidth={1.75} className="shrink-0" />
                  <span>Trajet femmes uniquement (conductrice et passagères uniquement)</span>
                </div>
              )}
              {trip.isRegular && trip.regularDays && (
                <div className="flex items-center gap-2.5">
                  <Repeat size={16} strokeWidth={1.75} className="text-slate-500 shrink-0" />
                  <span>Trajet régulier : {trip.regularDays.join(', ')}</span>
                </div>
              )}
              {trip.note && (
                <p className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  Note du conducteur : {trip.note}
                </p>
              )}
            </div>
          </Card>

          <AxisMap fromPointId={trip.fromPointId} toPointId={trip.toPointId} />

          {/* Carte conducteur */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  firstName={driver.firstName}
                  lastName={driver.lastName}
                  imageDataUrl={driver.avatarDataUrl}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {driver.firstName} {driver.lastName}
                    </h2>
                    {driver.isVerifiedDriver && <Badge variant="verified">Vérifié</Badge>}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <RatingDisplay value={driver.driverRating} count={driver.driverTripsCount} />
                    <span aria-hidden="true">·</span>
                    <span>Inscrit depuis {driver.joinedAt.slice(0, 4)}</span>
                  </div>
                </div>
              </div>
            </div>

            {driver.vehicle && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <Car size={18} strokeWidth={1.75} className="text-slate-600 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">
                      {driver.vehicle.brand} {driver.vehicle.model} · {driver.vehicle.color}
                    </p>
                    <p className="text-xs text-slate-500">
                      Immatriculation :{' '}
                      <span className="font-mono font-semibold text-slate-700">
                        {maskPlate(driver.vehicle.plate)}
                      </span>{' '}
                      (complète après réservation)
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Avis récents */}
            <div className="pt-2">
              <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
                Avis récents sur {driver.firstName}
              </h3>
              {driverReviews.length > 0 ? (
                <div className="space-y-3">
                  {driverReviews.slice(0, 3).map((rev) => {
                    const author = users.find((u) => u.id === rev.authorId);
                    return (
                      <div
                        key={rev.id}
                        className="pb-3 border-b border-slate-100 last:border-0 last:pb-0 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-800">
                            {author ? author.firstName : 'Passager'}
                          </span>
                          <RatingDisplay value={rev.rating} />
                        </div>
                        <p className="text-slate-600 mt-1">{rev.comment}</p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Pas encore d’avis enregistré sur ce conducteur.
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Colonne droite : Choix Place / Colis, détail du prix, réservation */}
        <div className="lg:col-span-5">
          <Card padding="lg" className="space-y-5 lg:sticky lg:top-20">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setMode('seat')}
                className={`flex-1 min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'seat'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Réserver une place
              </button>
              <button
                type="button"
                disabled={!trip.acceptsParcels}
                onClick={() => setMode('parcel')}
                className={`flex-1 min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  mode === 'parcel'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Envoyer un colis
              </button>
            </div>

            {mode === 'seat' ? (
              <div className="space-y-4">
                {blockedForMale && (
                  <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300 text-sm text-slate-800 flex items-start gap-2.5">
                    <Lock size={18} strokeWidth={1.75} className="shrink-0 mt-0.5 text-slate-600" />
                    <div>
                      <p className="font-semibold">Trajet réservé aux passagères</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Votre profil est enregistré comme masculin. Vous ne pouvez pas réserver ce trajet femmes uniquement.
                      </p>
                    </div>
                  </div>
                )}

                <Select
                  label="Nombre de places à réserver"
                  value={String(seatsCount)}
                  disabled={isFull || blockedForMale}
                  onChange={(e) => setSeatsCount(Number(e.target.value))}
                >
                  {Array.from({ length: Math.max(1, trip.availableSeats) }, (_, idx) => idx + 1).map(
                    (n) => (
                      <option key={n} value={n}>
                        {n} place{n > 1 ? 's' : ''}
                      </option>
                    )
                  )}
                </Select>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Part carburant ({seatsCount} pl.)</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatCFA(fuelTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Part péage autoroute</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatCFA(tollTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Frais de service BOKKO</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatCFA(pricing.serviceFee)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
                    <span>Total à payer</span>
                    <span className="text-primary tabular-nums">{formatCFA(seatTotalAmount)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <Select
                  label="Taille du colis"
                  value={parcelSize}
                  onChange={(e) => setParcelSize(e.target.value as ParcelSize)}
                >
                  <option value="petit">
                    Petit (enveloppe, clés, petit sac) — {formatCFA(settings.parcelFees.petit)}
                  </option>
                  <option value="moyen">
                    Moyen (carton chaussure, sac moyen) — {formatCFA(settings.parcelFees.moyen)}
                  </option>
                  <option value="grand">
                    Grand (valise cabine ou gros carton) — {formatCFA(settings.parcelFees.grand)}
                  </option>
                </Select>

                <Textarea
                  label="Contenu du colis"
                  placeholder="Ex. Carton de documents fermés, vêtements..."
                  value={parcelDescription}
                  onChange={(e) => setParcelDescription(e.target.value)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Poids approx. (kg)"
                    type="number"
                    min={1}
                    max={25}
                    value={parcelWeightKg}
                    onChange={(e) => setParcelWeightKg(e.target.value)}
                  />
                  <Input
                    label="Nom du destinataire"
                    placeholder="Ex. Fatou Sow"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                  />
                </div>

                <Input
                  label="Téléphone du destinataire"
                  placeholder="+221 77 123 45 67"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                />

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Transport colis ({parcelSize})</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatCFA(parcelPricing.basePrice)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Frais de service BOKKO</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatCFA(parcelPricing.serviceFee)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
                    <span>Total à payer</span>
                    <span className="text-primary tabular-nums">
                      {formatCFA(parcelPricing.total)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {formError && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
                {formError}
              </p>
            )}

            <Button
              variant="primary"
              size="lg"
              fullWidth
              disabled={
                isOwnTrip ||
                (mode === 'seat' && (isFull || blockedForMale)) ||
                (mode === 'parcel' && !trip.acceptsParcels)
              }
              onClick={handleReserve}
            >
              {isOwnTrip
                ? 'Votre propre trajet'
                : mode === 'seat' && isFull
                ? 'Trajet complet'
                : 'Réserver et payer'}
            </Button>

            <div className="text-xs text-slate-500 space-y-1.5 pt-1">
              <p className="flex items-start gap-2">
                <ShieldCheck size={15} strokeWidth={1.75} className="text-primary shrink-0 mt-0.5" />
                <span>
                  Votre argent reste bloqué jusqu’à la fin du trajet. Remboursement intégral si le conducteur annule.
                </span>
              </p>
              <p>
                Annulation passager : sans pénalité (hors 300 F de frais) jusqu’à 12 h avant le départ ; 50 % retenus à moins de 12 h.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
