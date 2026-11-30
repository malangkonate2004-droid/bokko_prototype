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

export function DriverReviews() {
  const { users, currentUserId, updateUserRating } = useAuthStore();
  const bookings = useBookingsStore((s) => s.bookings);
  const { trips, reviews, addReview } = useTripsStore();
  const showToast = useToastStore((s) => s.showToast);

  const [ratingsByBooking, setRatingsByBooking] = useState<Record<string, number>>({});
  const [commentsByBooking, setCommentsByBooking] = useState<Record<string, string>>({});

  const currentUser = users.find((u) => u.id === currentUserId);
  if (!currentUser) return null;

  const myTripIds = new Set(
    trips.filter((t) => t.driverId === currentUser.id).map((t) => t.id)
  );

  const completedPassengerBookings = bookings.filter(
    (b) =>
      myTripIds.has(b.tripId) &&
      b.kind === 'seat' &&
      b.status === 'completed'
  );

  const pendingToReview = completedPassengerBookings.filter(
    (b) => !reviews.some((r) => r.bookingId === b.id && r.authorId === currentUser.id)
  );

  const receivedAboutMe = reviews.filter(
    (r) => r.targetId === currentUser.id && r.targetRole === 'driver'
  );

  const handleSubmit = (bookingId: string, tripId: string, passengerId: string) => {
    const score = ratingsByBooking[bookingId] || 5;
    const comment = (commentsByBooking[bookingId] || '').trim();
    if (!comment) {
      showToast('Ajoutez un court commentaire avant de publier.', 'error');
      return;
    }

    addReview({
      tripId,
      bookingId,
      authorId: currentUser.id,
      targetId: passengerId,
      targetRole: 'passenger',
      rating: score,
      comment,
    });

    const allForPax = [
      ...reviews.filter((r) => r.targetId === passengerId && r.targetRole === 'passenger'),
      { rating: score },
    ];
    const avg = allForPax.reduce((sum, r) => sum + r.rating, 0) / allForPax.length;
    updateUserRating(passengerId, 'passenger', avg);
    showToast('Avis sur le passager publié.');
  };

  return (
    <div className="space-y-6">
      <Card padding="md" className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Votre note moyenne conducteur</p>
          <div className="mt-1">
            <RatingDisplay
              value={currentUser.driverRating}
              count={currentUser.driverTripsCount}
            />
          </div>
        </div>
        <p className="text-xs text-slate-500">{receivedAboutMe.length} avis reçus</p>
      </Card>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Passagers à noter</h2>
        {pendingToReview.length === 0 ? (
          <Card padding="md">
            <p className="text-sm text-slate-600">
              Aucun passager en attente de notation.
            </p>
          </Card>
        ) : (
          pendingToReview.map((b) => {
            const trp = trips.find((t) => t.id === b.tripId);
            const pax = users.find((u) => u.id === b.passengerId);
            const fromPt = MEETING_POINTS.find((p) => p.id === trp?.fromPointId);
            const toPt = MEETING_POINTS.find((p) => p.id === trp?.toPointId);
            if (!trp || !pax || !fromPt || !toPt) return null;

            return (
              <Card key={b.id} padding="md" className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500">
                    {formatFullDate(trp.date)} · {fromPt.shortName} → {toPt.shortName}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900">
                    Passager : {pax.firstName} {pax.lastName}
                  </h3>
                </div>
                <RatingInput
                  value={ratingsByBooking[b.id] || 5}
                  onChange={(val) =>
                    setRatingsByBooking((prev) => ({ ...prev, [b.id]: val }))
                  }
                />
                <Textarea
                  label="Commentaire"
                  placeholder="Ponctualité au point de rendez-vous..."
                  value={commentsByBooking[b.id] || ''}
                  onChange={(e) =>
                    setCommentsByBooking((prev) => ({ ...prev, [b.id]: e.target.value }))
                  }
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleSubmit(b.id, trp.id, pax.id)}
                >
                  Publier l’avis
                </Button>
              </Card>
            );
          })
        )}
      </section>

      <Card padding="md" className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Avis reçus des passagers</h3>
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
                      {author?.firstName || 'Passager'}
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
  );
}
