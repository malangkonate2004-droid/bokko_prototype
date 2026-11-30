import { FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, Loader2, Share2, ShieldCheck } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Input } from '@/src/components/ui/Input';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { downloadTripICS } from '@/src/lib/ics';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function PaymentPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();

  const bookings = useBookingsStore((s) => s.bookings);
  const confirmPayment = useBookingsStore((s) => s.confirmPayment);
  const trips = useTripsStore((s) => s.trips);
  const users = useAuthStore((s) => s.users);
  const currentUserId = useAuthStore((s) => s.currentUserId);
  const showToast = useToastStore((s) => s.showToast);

  const booking = bookings.find((b) => b.id === bookingId);
  const trip = trips.find((t) => t.id === booking?.tripId);
  const driver = users.find((u) => u.id === trip?.driverId);
  const currentUser = users.find((u) => u.id === currentUserId);
  const fromPt = MEETING_POINTS.find((p) => p.id === trip?.fromPointId);
  const toPt = MEETING_POINTS.find((p) => p.id === trip?.toPointId);

  const [provider, setProvider] = useState<'wave' | 'orange_money'>('wave');
  const [phone, setPhone] = useState<string>(currentUser?.phone || '+221 77 ');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  if (!booking || !trip || !fromPt || !toPt || !driver) {
    return (
      <EmptyState
        title="Réservation introuvable"
        description="Cette réservation n’existe pas ou a déjà été annulée."
        actionLabel="Retour à l’accueil"
        onAction={() => navigate('/')}
      />
    );
  }

  const isPaid = booking.paymentStatus !== 'unpaid';

  const handlePay = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (phone.replace(/\s+/g, '').length < 9) {
      setError('Veuillez saisir un numéro mobile sénégalais valide.');
      return;
    }

    setIsProcessing(true);
    setTimeout(() => {
      confirmPayment(booking.id, provider, phone.trim(), `${fromPt.city} → ${toPt.city}`);
      setIsProcessing(false);
      showToast('Paiement confirmé. Demande transmise au conducteur.');
    }, 2000);
  };

  const handleDownloadICS = () => {
    downloadTripICS({
      title: `BOKKO : ${fromPt.city} → ${toPt.city}`,
      date: trip.date,
      startTime: trip.departureTime,
      durationMin: trip.estimatedDurationMin,
      location: fromPt.name,
      description: `Réservation ${booking.code} avec ${driver.firstName} ${driver.lastName} (${driver.vehicle?.brand || ''} ${driver.vehicle?.model || ''}).`,
      filename: `bokko-${booking.code}.ics`,
    });
    showToast('Événement ajouté au fichier calendrier (.ics).');
  };

  const handleShare = async () => {
    const shareText = `Je voyage avec BOKKO (${booking.code}) le ${formatFullDate(
      trip.date
    )} à ${formatTimeFr(trip.departureTime)} de ${fromPt.name} vers ${toPt.name}. Conducteur : ${
      driver.firstName
    } (${driver.vehicle?.brand || ''} ${driver.vehicle?.plate || ''}).`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      showToast('Détails du trajet copiés pour partage avec un proche.');
    } catch {
      showToast('Résumé prêt à être partagé : ' + booking.code, 'info');
    }
  };

  if (isPaid) {
    return (
      <div className="max-w-xl mx-auto space-y-5">
        <Card padding="lg" className="space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={28} strokeWidth={1.75} className="text-primary shrink-0 mt-0.5" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Paiement enregistré</h1>
              <p className="text-sm text-slate-600 mt-1">
                Votre demande a été envoyée à {driver.firstName}. Vous serez averti dès sa confirmation.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Code de réservation</span>
              <span className="font-mono font-bold text-slate-900">{booking.code}</span>
            </div>
            {booking.kind === 'parcel' && booking.handoverCode && (
              <div className="flex justify-between">
                <span className="text-slate-600">Code de remise colis</span>
                <span className="font-mono font-bold text-primary text-base">
                  {booking.handoverCode}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">Trajet</span>
              <span className="font-medium text-slate-900">
                {fromPt.shortName} → {toPt.shortName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Départ</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatFullDate(trip.date)} à {formatTimeFr(trip.departureTime)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200">
              <span className="font-semibold text-slate-900">Montant bloqué</span>
              <span className="font-bold text-primary tabular-nums">
                {formatCFA(booking.totalAmount)}
              </span>
            </div>
          </div>

          {booking.kind === 'parcel' && booking.handoverCode && (
            <p className="text-xs text-slate-700 bg-accent-light border border-[#F2DF99] rounded-xl p-3">
              Transmettez le code à 4 chiffres ({booking.handoverCode}) au destinataire ({booking.recipientName}). Le conducteur le saisira à la remise.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button variant="outline" onClick={handleDownloadICS}>
              <CalendarPlus size={16} strokeWidth={1.75} aria-hidden="true" />
              Ajouter au calendrier
            </Button>
            <Button variant="outline" onClick={handleShare}>
              <Share2 size={16} strokeWidth={1.75} aria-hidden="true" />
              Partager avec un proche
            </Button>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to={booking.kind === 'parcel' ? '/passager/colis' : '/passager/reservations'}
              className="w-full"
            >
              <Button variant="primary" fullWidth>
                {booking.kind === 'parcel' ? 'Suivre mon colis' : 'Voir mes réservations'}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Paiement sécurisé (simulation)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {fromPt.shortName} → {toPt.shortName} · {formatFullDate(trip.date)} à{' '}
          {formatTimeFr(trip.departureTime)}
        </p>
      </div>

      <Card padding="lg" className="space-y-5">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">
              {booking.kind === 'parcel'
                ? `Envoi colis (${booking.parcelSize})`
                : `${booking.seatsCount} place${booking.seatsCount > 1 ? 's' : ''}`}
            </p>
            <p className="text-sm font-medium text-slate-800">Réservation {booking.code}</p>
          </div>
          <p className="text-xl font-bold text-primary tabular-nums">
            {formatCFA(booking.totalAmount)}
          </p>
        </div>

        <form onSubmit={handlePay} className="space-y-4">
          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-800 block">
              Moyen de paiement mobile
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setProvider('wave')}
                className={`min-h-[56px] p-3.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                  provider === 'wave'
                    ? 'border-[#1BA8F0] bg-[#F0F9FF]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#1BA8F0] shrink-0" />
                  <span className="font-bold text-slate-900 text-sm">Wave</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Paiement mobile</p>
              </button>

              <button
                type="button"
                onClick={() => setProvider('orange_money')}
                className={`min-h-[56px] p-3.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                  provider === 'orange_money'
                    ? 'border-[#FF7900] bg-[#FFF7ED]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#FF7900] shrink-0" />
                  <span className="font-bold text-slate-900 text-sm">Orange Money</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Paiement mobile</p>
              </button>
            </div>
          </div>

          <Input
            label={`Numéro ${provider === 'wave' ? 'Wave' : 'Orange Money'}`}
            type="tel"
            placeholder="+221 77 458 12 30"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={error}
          />

          <div className="p-3.5 rounded-xl bg-primary-light border border-primary-border text-xs text-slate-800 flex items-start gap-2.5">
            <ShieldCheck size={16} strokeWidth={1.75} className="text-primary shrink-0 mt-0.5" />
            <span>
              Votre argent reste bloqué jusqu’à la fin du trajet. Remboursement intégral si le conducteur annule.
            </span>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 size={18} strokeWidth={1.75} className="animate-spin" />
                Validation en cours...
              </>
            ) : (
              `Payer ${formatCFA(booking.totalAmount)}`
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
