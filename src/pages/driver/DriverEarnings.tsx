import { FormEvent, useState } from 'react';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input, Select } from '@/src/components/ui/Input';
import { formatCFA, formatDateTimeShort } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function DriverEarnings() {
  const { users, currentUserId, updateCurrentUserProfile } = useAuthStore();
  const trips = useTripsStore((s) => s.trips);
  const { bookings, payments } = useBookingsStore();
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = users.find((u) => u.id === currentUserId);
  const [provider, setProvider] = useState<'wave' | 'orange_money'>(
    currentUser?.payoutProvider || 'wave'
  );
  const [payoutPhone, setPayoutPhone] = useState<string>(
    currentUser?.payoutPhone || currentUser?.phone || '+221 77 '
  );

  if (!currentUser) return null;

  const myTripIds = new Set(
    trips.filter((t) => t.driverId === currentUser.id).map((t) => t.id)
  );

  const blockedSum = bookings
    .filter((b) => myTripIds.has(b.tripId) && b.paymentStatus === 'escrow')
    .reduce((sum, b) => sum + Math.max(0, b.totalAmount - b.serviceFee), 0);

  const payouts = payments.filter(
    (p) => p.userId === currentUser.id && p.type === 'payout'
  );
  const paidSum = payouts.reduce((sum, p) => sum + p.amount, 0);

  const handleSavePayout = (e: FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile({
      payoutProvider: provider,
      payoutPhone: payoutPhone.trim(),
    });
    showToast('Compte de versement enregistré.');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card padding="lg">
          <p className="text-xs text-slate-500">Montant bloqué (trajets à venir)</p>
          <p className="text-2xl font-bold text-primary tabular-nums mt-1">
            {formatCFA(blockedSum)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Versé automatiquement dès que vous terminez le trajet.
          </p>
        </Card>
        <Card padding="lg">
          <p className="text-xs text-slate-500">Frais partagés déjà versés</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatCFA(paidSum)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Total cumulé sur votre compte {provider === 'wave' ? 'Wave' : 'Orange Money'}.
          </p>
        </Card>
      </div>

      <Card padding="lg">
        <h2 className="text-base font-bold text-slate-900 mb-3">
          Compte de versement
        </h2>
        <form onSubmit={handleSavePayout} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Select
            label="Opérateur"
            value={provider}
            onChange={(e) => setProvider(e.target.value as 'wave' | 'orange_money')}
          >
            <option value="wave">Wave</option>
            <option value="orange_money">Orange Money</option>
          </Select>
          <Input
            label="Numéro de réception"
            value={payoutPhone}
            onChange={(e) => setPayoutPhone(e.target.value)}
          />
          <Button type="submit" variant="primary" size="md">
            Enregistrer
          </Button>
        </form>
      </Card>

      <Card padding="none" className="divide-y divide-slate-100">
        <div className="px-4 py-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Historique des versements</h3>
        </div>
        {payouts.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">Aucun versement effectué pour l’instant.</p>
        ) : (
          payouts.map((p) => (
            <div key={p.id} className="p-4 flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{p.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {p.provider === 'wave' ? 'Wave' : 'Orange Money'} ({p.phone}) ·{' '}
                  {formatDateTimeShort(p.createdAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-primary tabular-nums">+{formatCFA(p.amount)}</p>
                <Badge variant="primary">Versé</Badge>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
