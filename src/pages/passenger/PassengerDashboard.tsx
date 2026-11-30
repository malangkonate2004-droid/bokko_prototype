import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Car,
  Flag,
  MessageSquare,
  Phone,
  Share2,
} from 'lucide-react';
import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Input, Textarea } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function PassengerDashboard() {
  const navigate = useNavigate();
  const { users, currentUserId } = useAuthStore();
  const bookings = useBookingsStore((s) => s.bookings);
  const createDispute = useBookingsStore((s) => s.createDispute);
  const trips = useTripsStore((s) => s.trips);
  const showToast = useToastStore((s) => s.showToast);

  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Comportement inapproprié ou retard');
  const [reportDetails, setReportDetails] = useState('');

  const currentUser = users.find((u) => u.id === currentUserId);
  if (!currentUser) return null;

  const myBookings = bookings.filter((b) => b.passengerId === currentUser.id);
  const upcomingSeatBookings = myBookings
    .filter(
      (b) =>
        b.kind === 'seat' &&
        (b.status === 'accepted' || b.status === 'pending_driver' || b.status === 'pending_payment')
    )
    .map((b) => ({ booking: b, trip: trips.find((t) => t.id === b.tripId) }))
    .filter((item) => item.trip && item.trip.status === 'scheduled')
    .sort((a, b) =>
      `${a.trip!.date}T${a.trip!.departureTime}`.localeCompare(
        `${b.trip!.date}T${b.trip!.departureTime}`
      )
    );

  const nextItem = upcomingSeatBookings[0];
  const nextDriver = nextItem ? users.find((u) => u.id === nextItem.trip!.driverId) : undefined;
  const fromPt = nextItem
    ? MEETING_POINTS.find((p) => p.id === nextItem.trip!.fromPointId)
    : undefined;
  const toPt = nextItem
    ? MEETING_POINTS.find((p) => p.id === nextItem.trip!.toPointId)
    : undefined;

  const activeParcelsCount = myBookings.filter(
    (b) => b.kind === 'parcel' && b.status !== 'cancelled' && b.parcelStatus !== 'delivered'
  ).length;

  const handleShareTracking = async () => {
    const code = nextItem?.booking.code || 'SUIVI';
    const fakeLink = `https://bokko.local/suivi/${code}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(
          `Suivi de mon trajet BOKKO (${code}) : ${fakeLink}`
        );
      }
      showToast(`Lien de suivi copié : ${fakeLink}`);
    } catch {
      showToast(`Lien de suivi généré : ${fakeLink}`, 'info');
    }
  };

  const handleTriggerSos = () => {
    setSosSent(true);
    const contact = currentUser.emergencyContactName || 'votre contact d’urgence';
    showToast(`Alerte envoyée à ${contact} avec votre position.`, 'error');
  };

  const handleSubmitReport = () => {
    if (!nextItem || !nextDriver || !reportDetails.trim()) {
      showToast('Décrivez le motif du signalement.', 'error');
      return;
    }
    createDispute({
      bookingId: nextItem.booking.id,
      tripId: nextItem.trip!.id,
      reporterId: currentUser.id,
      reportedUserId: nextDriver.id,
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setReportDetails('');
    setReportModalOpen(false);
    showToast('Signalement enregistré et transmis à la modération.');
  };

  return (
    <div className="space-y-6">
      {/* Prochain trajet */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Prochain trajet</h2>

        {nextItem && nextItem.trip && nextDriver && fromPt && toPt ? (
          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {formatFullDate(nextItem.trip.date)} · Code {nextItem.booking.code}
                </p>
                <p className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5 tabular-nums">
                  {formatTimeFr(nextItem.trip.departureTime)} · {fromPt.shortName} → {toPt.shortName}
                </p>
                <p className="text-sm text-slate-600 mt-0.5">
                  Point de rencontre : <span className="font-medium text-slate-900">{fromPt.name}</span>
                </p>
              </div>
              <Badge
                variant={nextItem.booking.status === 'accepted' ? 'primary' : 'neutral'}
              >
                {nextItem.booking.status === 'accepted'
                  ? 'Confirmée'
                  : nextItem.booking.status === 'pending_driver'
                  ? 'En attente conducteur'
                  : 'Paiement en attente'}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar
                  firstName={nextDriver.firstName}
                  lastName={nextDriver.lastName}
                  imageDataUrl={nextDriver.avatarDataUrl}
                  size="md"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {nextDriver.firstName} {nextDriver.lastName}
                    </span>
                    {nextDriver.isVerifiedDriver && <Badge variant="verified">Vérifié</Badge>}
                  </div>
                  {nextDriver.vehicle && (
                    <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
                      <Car size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {nextDriver.vehicle.brand} {nextDriver.vehicle.model} ({nextDriver.vehicle.color}) · Plaque{' '}
                        <span className="font-mono font-bold text-slate-900">
                          {nextDriver.vehicle.plate}
                        </span>
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right">
                <p className="text-base font-bold text-primary tabular-nums">
                  {formatCFA(nextItem.booking.totalAmount)}
                </p>
                <p className="text-xs text-slate-500">
                  {nextItem.booking.seatsCount} place{nextItem.booking.seatsCount > 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href={`tel:${nextDriver.phone.replace(/\s+/g, '')}`}
                onClick={() => showToast(`Appel vers ${nextDriver.phone}`, 'info')}
              >
                <Button variant="primary" size="sm">
                  <Phone size={15} strokeWidth={1.75} aria-hidden="true" />
                  Appeler
                </Button>
              </a>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/passager/messages')}
              >
                <MessageSquare size={15} strokeWidth={1.75} aria-hidden="true" />
                Message
              </Button>
              <Button variant="outline" size="sm" onClick={handleShareTracking}>
                <Share2 size={15} strokeWidth={1.75} aria-hidden="true" />
                Partager le trajet
              </Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            title="Aucun trajet à venir"
            description="Vous n’avez pas encore de place réservée pour les prochains jours."
            actionLabel="Rechercher un trajet"
            onAction={() => navigate('/recherche')}
          />
        )}
      </section>

      {/* Outils de sécurité */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md" className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Sécurité pendant le trajet</h2>
          <p className="text-xs text-slate-600">
            Contact d’urgence :{' '}
            {currentUser.emergencyContactName
              ? `${currentUser.emergencyContactName} (${currentUser.emergencyContactPhone})`
              : 'Non renseigné (modifiable dans votre profil)'}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" size="sm" onClick={handleShareTracking}>
              <Share2 size={15} strokeWidth={1.75} aria-hidden="true" />
              Partager mon trajet
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setSosSent(false);
                setSosModalOpen(true);
              }}
            >
              <AlertTriangle size={15} strokeWidth={1.75} aria-hidden="true" />
              Bouton SOS
            </Button>
            {nextItem && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReportModalOpen(true)}
              >
                <Flag size={15} strokeWidth={1.75} aria-hidden="true" />
                Signaler
              </Button>
            )}
          </div>
        </Card>

        <Card padding="md" className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Résumé de votre activité</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Link
              to="/passager/reservations"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-primary transition-colors"
            >
              <p className="text-xs text-slate-500">Réservations à venir</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                {upcomingSeatBookings.length}
              </p>
            </Link>
            <Link
              to="/passager/colis"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-primary transition-colors"
            >
              <p className="text-xs text-slate-500">Colis en cours</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                {activeParcelsCount}
              </p>
            </Link>
          </div>
        </Card>
      </section>

      {/* Modale SOS rouge */}
      <Modal
        open={sosModalOpen}
        onClose={() => setSosModalOpen(false)}
        title="Alerte d’urgence SOS"
      >
        {sosSent ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
              <p className="font-bold">
                Alerte envoyée à votre contact d’urgence avec votre position.
              </p>
              <p className="mt-1 text-xs text-red-800">
                Position transmise : Axe Dakar – Thiès (14.7421° N, 17.3812° W) · Contact :{' '}
                {currentUser.emergencyContactPhone || '+221 77 310 44 89'}.
              </p>
            </div>
            <Button variant="outline" fullWidth onClick={() => setSosModalOpen(false)}>
              Fermer
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              Confirmez l’envoi immédiat d’une alerte avec votre position GPS et les détails du véhicule à votre contact d’urgence (
              {currentUser.emergencyContactName || 'Contact d’urgence'}).
            </p>
            <div className="flex gap-3">
              <Button variant="outline" fullWidth onClick={() => setSosModalOpen(false)}>
                Annuler
              </Button>
              <Button variant="danger" fullWidth onClick={handleTriggerSos}>
                Envoyer l’alerte SOS
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modale signalement */}
      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Signaler un utilisateur"
      >
        <div className="space-y-4">
          <Input
            label="Motif"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          />
          <Textarea
            label="Détails de l’incident"
            placeholder="Expliquez brièvement la situation..."
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
          />
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setReportModalOpen(false)}>
              Annuler
            </Button>
            <Button variant="danger" fullWidth onClick={handleSubmitReport}>
              Envoyer le signalement
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
