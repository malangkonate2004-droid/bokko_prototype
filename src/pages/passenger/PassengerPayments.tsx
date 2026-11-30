import { Badge } from '@/src/components/ui/Badge';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { formatCFA, formatDateTimeShort } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';

const typeLabels = {
  payment: 'Paiement',
  refund: 'Remboursement',
  penalty: 'Pénalité',
  payout: 'Versement',
};

export function PassengerPayments() {
  const currentUserId = useAuthStore((s) => s.currentUserId);
  const payments = useBookingsStore((s) => s.payments);

  const myPayments = payments.filter((p) => p.userId === currentUserId && p.type !== 'payout');

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-slate-900">Historique des paiements</h2>

      {myPayments.length === 0 ? (
        <EmptyState
          title="Aucune opération enregistrée"
          description="Vos paiements Wave ou Orange Money, remboursements et retenues apparaissent ici."
        />
      ) : (
        <Card padding="none" className="divide-y divide-slate-100">
          {myPayments.map((p) => (
            <div
              key={p.id}
              className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{p.label}</span>
                  <Badge
                    variant={
                      p.type === 'refund'
                        ? 'primary'
                        : p.type === 'penalty'
                        ? 'danger'
                        : 'neutral'
                    }
                  >
                    {typeLabels[p.type]}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {p.provider === 'wave' ? 'Wave' : 'Orange Money'} ({p.phone}) ·{' '}
                  {formatDateTimeShort(p.createdAt)}
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`font-bold tabular-nums ${
                    p.type === 'refund'
                      ? 'text-primary'
                      : p.type === 'penalty'
                      ? 'text-red-600'
                      : 'text-slate-900'
                  }`}
                >
                  {p.type === 'refund' ? '+' : '-'}
                  {formatCFA(p.amount)}
                </p>
                <p className="text-xs text-slate-500">
                  {p.status === 'escrow'
                    ? 'Bloqué en sécurité'
                    : p.status === 'refunded'
                    ? 'Remboursé'
                    : 'Validé'}
                </p>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
