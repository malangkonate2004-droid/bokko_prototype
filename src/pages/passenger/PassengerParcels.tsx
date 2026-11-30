import { useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatCFA, formatFullDate, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useTripsStore } from '@/src/store/useTripsStore';

const parcelStatusLabels = {
  waiting: 'En attente de prise en charge',
  in_transit: 'Pris en charge',
  delivered: 'Livré',
};

export function PassengerParcels() {
  const navigate = useNavigate();
  const { users, currentUserId } = useAuthStore();
  const bookings = useBookingsStore((s) => s.bookings);
  const trips = useTripsStore((s) => s.trips);

  const myParcels = bookings.filter(
    (b) => b.passengerId === currentUserId && b.kind === 'parcel'
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900">Mes envois de colis</h2>
        <Button variant="primary" size="sm" onClick={() => navigate('/recherche?mode=colis')}>
          <Package size={16} strokeWidth={1.75} aria-hidden="true" />
          Envoyer un colis
        </Button>
      </div>

      {myParcels.length === 0 ? (
        <EmptyState
          title="Aucun colis envoyé"
          description="Confiez vos petits et moyens colis aux conducteurs vérifiés qui font l’axe Dakar – Thiès – AIBD."
          actionLabel="Trouver un conducteur"
          onAction={() => navigate('/recherche?mode=colis')}
        />
      ) : (
        <div className="space-y-3">
          {myParcels.map((p) => {
            const trp = trips.find((t) => t.id === p.tripId);
            const drv = users.find((u) => u.id === trp?.driverId);
            const fromPt = MEETING_POINTS.find((m) => m.id === trp?.fromPointId);
            const toPt = MEETING_POINTS.find((m) => m.id === trp?.toPointId);
            if (!trp || !drv || !fromPt || !toPt) return null;

            const statusKey = p.parcelStatus || 'waiting';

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
                      Destinataire : {p.recipientName} ({p.recipientPhone}) · Conducteur :{' '}
                      {drv.firstName} {drv.lastName}
                    </p>
                  </div>

                  <div className="text-right space-y-1.5">
                    <Badge
                      variant={
                        statusKey === 'delivered'
                          ? 'primary'
                          : statusKey === 'in_transit'
                          ? 'parcel'
                          : 'neutral'
                      }
                    >
                      {parcelStatusLabels[statusKey]}
                    </Badge>
                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatCFA(p.totalAmount)}
                    </p>
                  </div>
                </div>

                {p.handoverCode && (
                  <div className="p-3 rounded-xl bg-accent-light border border-[#F2DF99] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-accent-text font-medium">
                      Code de remise à transmettre au destinataire :
                    </span>
                    <span className="font-mono text-base font-bold text-slate-900 tracking-widest">
                      {p.handoverCode}
                    </span>
                  </div>
                )}

                {p.paymentStatus === 'unpaid' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/paiement/${p.id}`)}
                  >
                    Finaliser le paiement
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
