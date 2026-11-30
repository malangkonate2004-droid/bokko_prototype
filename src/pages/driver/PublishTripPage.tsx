import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { AxisMap } from '@/src/components/map/AxisMap';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input, Select, Textarea } from '@/src/components/ui/Input';
import { MAX_TRIPS_PER_DAY_PER_DRIVER, WEEKDAY_LABELS } from '@/src/config';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr, getOffsetDateISO } from '@/src/lib/format';
import { calculateSeatPricing, getCorridorInfo } from '@/src/lib/pricing';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useSettingsStore } from '@/src/store/useSettingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { LuggagePolicy } from '@/src/types';

export function PublishTripPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { users, currentUserId } = useAuthStore();
  const { trips, addTrip, updateTrip, canPublishOnDate, countTripsOnDate } = useTripsStore();
  const settings = useSettingsStore((s) => s.settings);
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = users.find((u) => u.id === currentUserId);
  const editTripId = searchParams.get('edit');
  const existingTrip = editTripId ? trips.find((t) => t.id === editTripId) : undefined;

  const todayISO = getOffsetDateISO(0);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [fromPointId, setFromPointId] = useState<string>(
    existingTrip?.fromPointId || 'mp-dk-vdn'
  );
  const [toPointId, setToPointId] = useState<string>(
    existingTrip?.toPointId || 'mp-th-promenade'
  );
  const [date, setDate] = useState<string>(existingTrip?.date || getOffsetDateISO(1));
  const [departureTime, setDepartureTime] = useState<string>(
    existingTrip?.departureTime || '08:00'
  );
  const [totalSeats, setTotalSeats] = useState<number>(existingTrip?.totalSeats || 3);
  const [luggagePolicy, setLuggagePolicy] = useState<LuggagePolicy>(
    existingTrip?.luggagePolicy || 'moyen'
  );
  const [acceptsParcels, setAcceptsParcels] = useState<boolean>(
    existingTrip ? existingTrip.acceptsParcels : true
  );
  const [womenOnly, setWomenOnly] = useState<boolean>(
    existingTrip ? existingTrip.womenOnly : false
  );
  const [isRegular, setIsRegular] = useState<boolean>(
    existingTrip ? existingTrip.isRegular : false
  );
  const [regularDays, setRegularDays] = useState<string[]>(
    existingTrip?.regularDays || ['lun', 'mer', 'ven']
  );
  const [note, setNote] = useState<string>(existingTrip?.note || '');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (currentUser?.gender === 'M' && womenOnly) {
      setWomenOnly(false);
    }
  }, [currentUser?.gender, womenOnly]);

  if (!currentUser) return null;

  // Blocage si documents non validés
  if (!currentUser.isVerifiedDriver) {
    return (
      <Card padding="lg" className="max-w-xl space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert size={24} strokeWidth={1.75} className="text-accent-text shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Vérification de vos documents requise
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Pour garantir la sécurité des passagers BOKKO, vous devez envoyer votre CNI, votre permis de conduire, votre carte grise et votre photo de profil avant de publier un trajet.
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={() => navigate('/conducteur/documents')}>
          Compléter mes documents
        </Button>
      </Card>
    );
  }

  const fromPt = MEETING_POINTS.find((p) => p.id === fromPointId)!;
  const toPt = MEETING_POINTS.find((p) => p.id === toPointId)!;
  const corridor = getCorridorInfo(fromPt.city, toPt.city, settings.corridors);
  const pricing = calculateSeatPricing(fromPt.city, toPt.city, totalSeats, settings);

  const dayLimitReached = !canPublishOnDate(currentUser.id, date, existingTrip?.id);
  const dayCount = countTripsOnDate(currentUser.id, date);

  const toggleDay = (dayKey: string) => {
    setRegularDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey]
    );
  };

  const handleNext = () => {
    setError('');
    if (step === 1 && fromPointId === toPointId) {
      setError('Le point de départ et le point d’arrivée doivent être différents.');
      return;
    }
    if (step === 2 && dayLimitReached) {
      setError(
        `Limite atteinte : vous ne pouvez pas publier plus de ${MAX_TRIPS_PER_DAY_PER_DRIVER} trajets le même jour (${dayCount}/${MAX_TRIPS_PER_DAY_PER_DRIVER} déjà publiés le ${formatFullDate(
          date
        )}).`
      );
      return;
    }
    setStep((s) => (s < 5 ? ((s + 1) as typeof step) : s));
  };

  const handlePublish = () => {
    setError('');
    if (dayLimitReached) {
      setError(
        `Limite de ${MAX_TRIPS_PER_DAY_PER_DRIVER} trajets par jour dépassée pour cette date.`
      );
      return;
    }

    if (existingTrip) {
      updateTrip(existingTrip.id, {
        fromPointId,
        toPointId,
        date,
        departureTime,
        estimatedDurationMin: corridor.durationMin,
        totalSeats,
        availableSeats: Math.min(totalSeats, existingTrip.availableSeats),
        luggagePolicy,
        acceptsParcels,
        womenOnly,
        isRegular,
        regularDays: isRegular ? regularDays : undefined,
        note: note.trim() || undefined,
      });
      showToast('Trajet mis à jour.');
    } else {
      addTrip({
        driverId: currentUser.id,
        fromPointId,
        toPointId,
        date,
        departureTime,
        estimatedDurationMin: corridor.durationMin,
        totalSeats,
        availableSeats: totalSeats,
        luggagePolicy,
        acceptsParcels,
        womenOnly,
        isRegular,
        regularDays: isRegular ? regularDays : undefined,
        note: note.trim() || undefined,
      });
      showToast('Trajet publié avec succès.');
    }
    navigate('/conducteur/trajets');
  };

  const stepLabels = ['Itinéraire', 'Date et heure', 'Places et options', 'Régularité', 'Récapitulatif'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {existingTrip ? 'Modifier le trajet' : 'Publier un trajet'}
          </h2>
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {stepLabels.map((lbl, idx) => {
              const sNum = (idx + 1) as typeof step;
              const active = step === sNum;
              const done = step > sNum;
              return (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => sNum < step && setStep(sNum)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-primary text-white'
                      : done
                      ? 'bg-primary-light text-primary'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  0{sNum}. {lbl}
                </button>
              );
            })}
          </div>
        </div>

        <Card padding="lg" className="space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <Select
                label="Point de rencontre de départ"
                value={fromPointId}
                onChange={(e) => setFromPointId(e.target.value)}
              >
                {MEETING_POINTS.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Point de dépose à l’arrivée"
                value={toPointId}
                onChange={(e) => setToPointId(e.target.value)}
              >
                {MEETING_POINTS.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}
                  </option>
                ))}
              </Select>
              <AxisMap fromPointId={fromPointId} toPointId={toPointId} compact />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="Date du trajet"
                  type="date"
                  min={todayISO}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                <Input
                  label="Heure de départ"
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                />
              </div>
              <p className="text-xs text-slate-600">
                Trajets déjà publiés à cette date : {dayCount} / {MAX_TRIPS_PER_DAY_PER_DRIVER} maximum par jour.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Select
                  label="Places disponibles pour passagers"
                  value={String(totalSeats)}
                  onChange={(e) => setTotalSeats(Number(e.target.value))}
                >
                  <option value="1">1 place</option>
                  <option value="2">2 places</option>
                  <option value="3">3 places</option>
                  <option value="4">4 places</option>
                </Select>

                <Select
                  label="Bagages acceptés"
                  value={luggagePolicy}
                  onChange={(e) => setLuggagePolicy(e.target.value as LuggagePolicy)}
                >
                  <option value="aucun">Aucun bagage</option>
                  <option value="petit">Petit sac à dos</option>
                  <option value="moyen">Valise cabine / sac moyen</option>
                  <option value="grand">Grande valise soute</option>
                </Select>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptsParcels}
                  onChange={(e) => setAcceptsParcels(e.target.checked)}
                  className="w-4 h-4 accent-[#0C6D50]"
                />
                <span className="text-sm text-slate-800">
                  J’accepte de transporter des colis sur ce trajet
                </span>
              </label>

              {currentUser.gender === 'F' && (
                <label className="flex items-center gap-3 p-3.5 rounded-xl border border-[#F2DF99] bg-accent-light cursor-pointer">
                  <input
                    type="checkbox"
                    checked={womenOnly}
                    onChange={(e) => setWomenOnly(e.target.checked)}
                    className="w-4 h-4 accent-[#0C6D50]"
                  />
                  <span className="text-sm font-medium text-accent-text">
                    Trajet femmes uniquement (réservé aux passagères)
                  </span>
                </label>
              )}

              <Textarea
                label="Précision pour les passagers (facultatif)"
                placeholder="Ex. Rendez-vous devant l’entrée principale, véhicule gris..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRegular}
                  onChange={(e) => setIsRegular(e.target.checked)}
                  className="w-4 h-4 accent-[#0C6D50]"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    C’est un trajet régulier
                  </p>
                  <p className="text-xs text-slate-500">
                    Affiche vos jours habituels aux passagers réguliers de l’axe.
                  </p>
                </div>
              </label>

              {isRegular && (
                <div className="space-y-2">
                  <span className="text-sm font-medium text-slate-800 block">
                    Jours habituels
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAY_LABELS.map((d) => {
                      const active = regularDays.includes(d.key);
                      return (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => toggleDay(d.key)}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-medium cursor-pointer ${
                            active
                              ? 'bg-primary text-white border-primary'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 text-sm">
              <h3 className="text-base font-bold text-slate-900">
                Vérifiez votre trajet avant publication
              </h3>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Itinéraire</span>
                  <span className="font-semibold text-slate-900">
                    {fromPt.shortName} → {toPt.shortName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Départ</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatFullDate(date)} à {formatTimeFr(departureTime)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Places proposées</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {totalSeats} places
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Colis acceptés</span>
                  <span className="font-semibold text-slate-900">
                    {acceptsParcels ? 'Oui' : 'Non'}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200">
                  <span className="font-semibold text-slate-900">Prix par place</span>
                  <span className="font-bold text-primary tabular-nums">
                    {formatCFA(pricing.seatPrice)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 1 ? (
              <Button
                variant="outline"
                onClick={() => setStep((s) => (s - 1) as typeof step)}
              >
                Précédent
              </Button>
            ) : (
              <div />
            )}

            {step < 5 ? (
              <Button variant="primary" onClick={handleNext}>
                Continuer
              </Button>
            ) : (
              <Button variant="primary" onClick={handlePublish}>
                {existingTrip ? 'Enregistrer les modifications' : 'Publier le trajet'}
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Panneau latéral : prix calculé automatiquement et verrouillé */}
      <div className="lg:col-span-5">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">Prix par place (verrouillé)</h3>
            <Lock size={16} strokeWidth={1.75} className="text-slate-500" aria-hidden="true" />
          </div>

          <Input
            label="Montant perçu par place"
            value={formatCFA(pricing.seatPrice)}
            disabled
            readOnly
          />

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Distance estimée</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {pricing.distanceKm} km
              </span>
            </div>
            <div className="flex justify-between">
              <span>Part carburant ({pricing.occupantsCount} occupants)</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatCFA(pricing.fuelSharePerSeat)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Part péage autoroute</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatCFA(pricing.tollSharePerSeat)}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed bg-primary-light border border-primary-border rounded-xl p-3">
            Prix plafonné au coût réel du trajet : vous partagez vos frais, vous ne faites pas de bénéfice.
          </p>
        </Card>
      </div>
    </div>
  );
}
