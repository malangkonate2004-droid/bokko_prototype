import { useState } from 'react';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Input } from '@/src/components/ui/Input';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function DriverParcels() {
  const { users, currentUserId } = useAuthStore();
  const trips = useTripsStore((s) => s.trips);
  const { bookings, validateParcelHandover } = useBookingsStore();
  const showToast = useToastStore((s) => s.showToast);

  const [codes, setCodes] = useState<Record<string, string>>({});

  const myTripIds = new Set(
    trips.filter((t) => t.driverId === currentUserId).map((t) => t.id)
  );
  const parcels = bookings.filter(
    (b) => myTripIds.has(b.tripId) && b.kind === 'parcel' && b.status !== 'cancelled'
  );

  const handleDeliver = (bookingId: string) => {
    const entered = (codes[bookingId] || '').trim();
    if (entered.length !== 4) {
      showToast('Saisissez le code à 4 chiffres du destinataire.', 'error');
      return;
    }
    const ok = validateParcelHandover(bookingId, entered);
    if (!ok) {
      showToast('Code de remise incorrect.', 'error');
      return;
    }
    showToast('Remise du colis validée.');
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-slate-900">
        Colis à transporter ({parcels.length})
      </h2>

      {parcels.length === 0 ? (
        <EmptyState
          title="Aucun colis sur vos trajets"
          description="Activez l’option « Colis accepté » lors de la publication d’un trajet pour transporter des colis."
        />
      ) : (
        <div className="space-y-3">
          {parcels.map((p) => {
            const trp = trips.find((t) => t.id === p.tripId);
            const sender = users.find((u) => u.id === p.passengerId);
            const fromPt = MEETING_POINTS.find((m) => m.id === trp?.fromPointId);
            const toPt = MEETING_POINTS.find((m) => m.id === trp?.toPointId);
            if (!trp || !sender || !fromPt || !toPt) return null;

            const isDelivered = p.parcelStatus === 'delivered';

            return (
              <Card key={p.id} padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {p.code} · {formatFullDate(trp.date)} à {formatTimeFr(trp.departureTime)}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      {fromPt.shortName} → {toPt.shortName}
                    </h3>
                    <p className="text-sm text-slate-700 mt-1">{p.parcelDescription}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Expéditeur : {sender.firstName} ({sender.phone}) · Destinataire :{' '}
                      <span className="font-medium text-slate-800">
                        {p.recipientName} ({p.recipientPhone})
                      </span>
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    <Badge variant={isDelivered ? 'primary' : 'parcel'}>
                      {isDelivered ? 'Livré' : 'À remettre'}
                    </Badge>
                    <p className="text-sm font-bold text-primary tabular-nums">
                      +{formatCFA(Math.max(0, p.totalAmount - p.serviceFee))}
                    </p>
                  </div>
                </div>

                {!isDelivered && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-end gap-3">
                    <div className="w-48">
                      <Input
                        label="Code de remise (4 chiffres)"
                        placeholder="Ex. 7315"
                        maxLength={4}
                        value={codes[p.id] || ''}
                        onChange={(e) =>
                          setCodes((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        hint={
                          p.handoverCode
                            ? `Indice démo : ${p.handoverCode}`
                            : undefined
                        }
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => handleDeliver(p.id)}
                    >
                      Valider la livraison
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
