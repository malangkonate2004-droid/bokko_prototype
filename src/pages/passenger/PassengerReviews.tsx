import { useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Textarea } from '@/src/components/ui/Input';
import { RatingDisplay, RatingInput } from '@/src/components/ui/Rating';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatFullDate } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function PassengerReviews() {
  const { users, currentUserId, updateUserRating } = useAuthStore();
  const bookings = useBookingsStore((s) => s.bookings);
  const { trips, reviews, addReview } = useTripsStore();
  const showToast = useToastStore((s) => s.showToast);

  const [ratingsByBooking, setRatingsByBooking] = useState<Record<string, number>>({});
  const [commentsByBooking, setCommentsByBooking] = useState<Record<string, string>>({});

  // Trajets passés à noter par le passager
  const completedBookings = bookings.filter(
    (b) => b.passengerId === currentUserId && b.status === 'completed'
  );

  const pendingToReview = completedBookings.filter(
    (b) => !reviews.some((r) => r.bookingId === b.id && r.authorId === currentUserId)
  );

  const writtenByMe = reviews.filter((r) => r.authorId === currentUserId);
  const receivedAboutMe = reviews.filter(
    (r) => r.targetId === currentUserId && r.targetRole === 'passenger'
  );

  const handleSubmit = (bookingId: string, tripId: string, driverId: string) => {
    if (!currentUserId) return;
    const score = ratingsByBooking[bookingId] || 5;
    const comment = (commentsByBooking[bookingId] || '').trim();
    if (!comment) {
      showToast('Ajoutez un court commentaire avant de publier.', 'error');
      return;
    }

    addReview({
      tripId,
      bookingId,
      authorId: currentUserId,
      targetId: driverId,
      targetRole: 'driver',
      rating: score,
      comment,
    });

    // Recalculer la note moyenne du conducteur
    const allForDriver = [
      ...reviews.filter((r) => r.targetId === driverId && r.targetRole === 'driver'),
      { rating: score },
    ];
    const avg =
      allForDriver.reduce((sum, item) => sum + item.rating, 0) / allForDriver.length;
    updateUserRating(driverId, 'driver', avg);

    showToast('Avis publié. Merci pour votre retour.');
  };

  return (
    <div className="space-y-6">
      {/* À noter */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Trajets terminés à noter</h2>
        {pendingToReview.length === 0 ? (
          <Card padding="md">
            <p className="text-sm text-slate-600">
              Vous avez noté tous vos trajets terminés.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {pendingToReview.map((b) => {
              const trp = trips.find((t) => t.id === b.tripId);
              const drv = users.find((u) => u.id === trp?.driverId);
              const fromPt = MEETING_POINTS.find((p) => p.id === trp?.fromPointId);
              const toPt = MEETING_POINTS.find((p) => p.id === trp?.toPointId);
              if (!trp || !drv || !fromPt || !toPt) return null;

              const score = ratingsByBooking[b.id] || 5;

              return (
                <Card key={b.id} padding="md" className="space-y-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {formatFullDate(trp.date)} · Conducteur : {drv.firstName} {drv.lastName}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900">
                      {fromPt.shortName} → {toPt.shortName}
                    </h3>
                  </div>

                  <RatingInput
                    value={score}
                    onChange={(val) =>
                      setRatingsByBooking((prev) => ({ ...prev, [b.id]: val }))
                    }
                  />

                  <Textarea
                    label="Votre avis"
                    placeholder="Ponctualité, conduite, respect du point de rencontre..."
                    value={commentsByBooking[b.id] || ''}
                    onChange={(e) =>
                      setCommentsByBooking((prev) => ({ ...prev, [b.id]: e.target.value }))
                    }
                  />

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleSubmit(b.id, trp.id, drv.id)}
                  >
                    Publier l’avis
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Avis reçus et donnés */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md" className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Avis reçus ({receivedAboutMe.length})</h3>
          {receivedAboutMe.length === 0 ? (
            <p className="text-xs text-slate-500">Aucun avis reçu pour l’instant.</p>
          ) : (
            <div className="space-y-3">
              {receivedAboutMe.map((r) => {
                const author = users.find((u) => u.id === r.authorId);
                return (
                  <div key={r.id} className="pb-2.5 border-b border-slate-100 last:border-0 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-800">
                        {author?.firstName || 'Conducteur'}
                      </span>
                      <RatingDisplay value={r.rating} />
                    </div>
                    <p className="text-slate-600 mt-1 text-xs">{r.comment}</p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card padding="md" className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Avis publiés ({writtenByMe.length})</h3>
          {writtenByMe.length === 0 ? (
            <p className="text-xs text-slate-500">Vous n’avez pas encore publié d’avis.</p>
          ) : (
            <div className="space-y-3">
              {writtenByMe.map((r) => {
                const target = users.find((u) => u.id === r.targetId);
                return (
                  <div key={r.id} className="pb-2.5 border-b border-slate-100 last:border-0 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-800">
                        Pour {target?.firstName || 'Utilisateur'}
                      </span>
                      <RatingDisplay value={r.rating} />
                    </div>
                    <p className="text-slate-600 mt-1 text-xs">{r.comment}</p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
