import { useState } from 'react';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input } from '@/src/components/ui/Input';
import { Modal } from '@/src/components/ui/Modal';
import { RatingDisplay } from '@/src/components/ui/Rating';
import { Tabs } from '@/src/components/ui/Tabs';
import { formatCFA } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useSettingsStore } from '@/src/store/useSettingsStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';
import { ParcelSize, UserDocument } from '@/src/types';

export function AdminPage() {
  const { users, reviewDocument, toggleUserSuspension } = useAuthStore();
  const { trips } = useTripsStore();
  const { bookings, disputes, resolveDispute } = useBookingsStore();
  const {
    settings,
    updateGeneralPricing,
    updateParcelFee,
    updateCorridor,
    resetSettings,
  } = useSettingsStore();
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState<'docs' | 'disputes' | 'users' | 'pricing' | 'stats'>('docs');
  const [rejectModal, setRejectModal] = useState<{
    userId: string;
    docType: UserDocument['type'];
    label: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState('Document illisible ou expiré.');

  // Conducteurs ayant des documents soumis
  const usersWithDocs = users.filter((u) =>
    u.documents.some((d) => d.status !== 'missing')
  );
  const pendingDocsCount = users.reduce(
    (sum, u) => sum + u.documents.filter((d) => d.status === 'pending').length,
    0
  );
  const openDisputesCount = disputes.filter((d) => d.status === 'open').length;

  // Statistiques simples
  const scheduledOrDoneTrips = trips.filter((t) => t.status !== 'cancelled');
  const totalSeatsOffered = scheduledOrDoneTrips.reduce((s, t) => s + t.totalSeats, 0);
  const totalSeatsBooked = scheduledOrDoneTrips.reduce(
    (s, t) => s + (t.totalSeats - t.availableSeats),
    0
  );
  const fillRate =
    totalSeatsOffered > 0 ? Math.round((totalSeatsBooked / totalSeatsOffered) * 100) : 0;
  const cancelledBookingsCount = bookings.filter((b) => b.status === 'cancelled').length;

  const confirmRejectDoc = () => {
    if (!rejectModal) return;
    reviewDocument(
      rejectModal.userId,
      rejectModal.docType,
      'rejected',
      rejectReason.trim() || 'Document refusé.'
    );
    setRejectModal(null);
    showToast('Document refusé avec motif.', 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Espace administration (démo locale)
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Validation des conducteurs, gestion des litiges, comptes et barème tarifaire.
        </p>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'docs', label: 'Documents', count: pendingDocsCount },
          { value: 'disputes', label: 'Litiges', count: openDisputesCount },
          { value: 'users', label: 'Utilisateurs', count: users.length },
          { value: 'pricing', label: 'Réglages de prix' },
          { value: 'stats', label: 'Statistiques' },
        ]}
      />

      {/* 1. Validation des documents */}
      {tab === 'docs' && (
        <div className="space-y-4">
          {usersWithDocs.map((u) => (
            <Card key={u.id} padding="md" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {u.firstName} {u.lastName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {u.phone} · {u.vehicle ? `${u.vehicle.brand} ${u.vehicle.model} (${u.vehicle.plate})` : 'Aucun véhicule'}
                  </p>
                </div>
                <Badge variant={u.isVerifiedDriver ? 'verified' : 'neutral'}>
                  {u.isVerifiedDriver ? 'Conducteur vérifié' : 'Vérification en cours'}
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {u.documents.map((doc) => (
                  <div
                    key={doc.type}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {doc.label}
                      </span>
                      <Badge
                        variant={
                          doc.status === 'approved'
                            ? 'verified'
                            : doc.status === 'rejected'
                            ? 'danger'
                            : doc.status === 'pending'
                            ? 'women'
                            : 'neutral'
                        }
                      >
                        {doc.status === 'approved'
                          ? 'Validé'
                          : doc.status === 'rejected'
                          ? 'Refusé'
                          : doc.status === 'pending'
                          ? 'En attente'
                          : 'Manquant'}
                      </Badge>
                    </div>

                    {doc.fileName && (
                      <p className="text-xs text-slate-500">Fichier : {doc.fileName}</p>
                    )}

                    {doc.fileDataUrl && (
                      <img
                        src={doc.fileDataUrl}
                        alt={doc.label}
                        className="w-full h-28 object-cover rounded-lg border border-slate-200"
                      />
                    )}

                    {doc.status !== 'missing' && (
                      <div className="flex gap-2 pt-1">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            reviewDocument(u.id, doc.type, 'approved');
                            showToast(`${doc.label} validé pour ${u.firstName}.`);
                          }}
                        >
                          Valider
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setRejectModal({
                              userId: u.id,
                              docType: doc.type,
                              label: doc.label,
                            })
                          }
                        >
                          Refuser
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 2. Litiges et signalements */}
      {tab === 'disputes' && (
        <div className="space-y-3">
          {disputes.length === 0 ? (
            <Card padding="md">
              <p className="text-sm text-slate-600">Aucun litige en cours.</p>
            </Card>
          ) : (
            disputes.map((dsp) => {
              const reporter = users.find((u) => u.id === dsp.reporterId);
              const reported = users.find((u) => u.id === dsp.reportedUserId);
              const bkg = bookings.find((b) => b.id === dsp.bookingId);

              return (
                <Card key={dsp.id} padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{dsp.reason}</h3>
                        <Badge variant={dsp.status === 'open' ? 'danger' : 'primary'}>
                          {dsp.status === 'open' ? 'Ouvert' : 'Clos'}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Signalé par {reporter?.firstName} {reporter?.lastName} contre{' '}
                        <span className="font-semibold text-slate-800">
                          {reported?.firstName} {reported?.lastName}
                        </span>{' '}
                        {bkg ? `· Réservation ${bkg.code} (${formatCFA(bkg.totalAmount)})` : ''}
                      </p>
                      <p className="text-sm text-slate-700 mt-2">{dsp.details}</p>
                      {dsp.resolutionNote && (
                        <p className="text-xs text-primary mt-1.5 font-medium">
                          Décision : {dsp.resolutionNote}
                        </p>
                      )}
                    </div>
                  </div>

                  {dsp.status === 'open' && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          resolveDispute(
                            dsp.id,
                            'refund',
                            'Passager remboursé intégralement par la modération.'
                          );
                          showToast('Passager remboursé et litige clos.');
                        }}
                      >
                        Rembourser le passager
                      </Button>
                      {reported && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (!reported.isSuspended) toggleUserSuspension(reported.id);
                            resolveDispute(
                              dsp.id,
                              'close',
                              `Compte de ${reported.firstName} suspendu suite au signalement.`
                            );
                            showToast(`${reported.firstName} suspendu.`);
                          }}
                        >
                          Suspendre {reported.firstName}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          resolveDispute(dsp.id, 'close', 'Dossier examiné et clos sans suite.');
                          showToast('Litige clos.');
                        }}
                      >
                        Clore le litige
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* 3. Utilisateurs */}
      {tab === 'users' && (
        <Card padding="none" className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Utilisateur</th>
                <th className="py-3 px-4">Rôle</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">
                      {u.firstName} {u.lastName}
                    </p>
                    <p className="text-xs text-slate-500">{u.phone}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    {u.roleChoice === 'both'
                      ? 'Passager & Conducteur'
                      : u.roleChoice === 'driver'
                      ? 'Conducteur'
                      : 'Passager'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-col gap-1">
                      <RatingDisplay value={u.driverRating || u.passengerRating} />
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1.5">
                      {u.isVerifiedDriver && <Badge variant="verified">Vérifié</Badge>}
                      {u.isSuspended ? (
                        <Badge variant="danger">Suspendu</Badge>
                      ) : (
                        <Badge variant="neutral">Actif</Badge>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      variant={u.isSuspended ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        toggleUserSuspension(u.id);
                        showToast(
                          u.isSuspended
                            ? `Compte de ${u.firstName} réactivé.`
                            : `Compte de ${u.firstName} suspendu.`,
                          'info'
                        );
                      }}
                    >
                      {u.isSuspended ? 'Réactiver' : 'Suspendre'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* 4. Réglages de prix (recalcule partout en direct) */}
      {tab === 'pricing' && (
        <div className="space-y-5">
          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Paramètres généraux de calcul
                </h2>
                <p className="text-xs text-slate-500">
                  Toute modification met à jour immédiatement les prix affichés dans l’application.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  resetSettings();
                  showToast('Tarifs par défaut restaurés.');
                }}
              >
                Restaurer par défaut
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <Input
                label="Prix carburant (F CFA / L)"
                type="number"
                value={settings.fuelPricePerLiter}
                onChange={(e) =>
                  updateGeneralPricing({ fuelPricePerLiter: Number(e.target.value) || 0 })
                }
              />
              <Input
                label="Consommation (L / 100 km)"
                type="number"
                step="0.5"
                value={settings.consumptionLPer100km}
                onChange={(e) =>
                  updateGeneralPricing({ consumptionLPer100km: Number(e.target.value) || 0 })
                }
              />
              <Input
                label="Frais de service passager (F)"
                type="number"
                step="50"
                value={settings.passengerServiceFee}
                onChange={(e) =>
                  updateGeneralPricing({ passengerServiceFee: Number(e.target.value) || 0 })
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-slate-100">
              {(['petit', 'moyen', 'grand'] as ParcelSize[]).map((sz) => (
                <Input
                  key={sz}
                  label={`Tarif colis ${sz} (F CFA)`}
                  type="number"
                  step="100"
                  value={settings.parcelFees[sz]}
                  onChange={(e) => updateParcelFee(sz, Number(e.target.value) || 0)}
                />
              ))}
            </div>
          </Card>

          <Card padding="lg" className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Distances et péages par tronçon
            </h3>
            <div className="divide-y divide-slate-100">
              {settings.corridors.map((cor) => (
                <div
                  key={cor.id}
                  className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center"
                >
                  <span className="text-sm font-semibold text-slate-900">
                    {cor.fromCity} ↔ {cor.toCity}
                  </span>
                  <Input
                    label="Distance (km)"
                    type="number"
                    value={cor.distanceKm}
                    onChange={(e) =>
                      updateCorridor(cor.id, { distanceKm: Number(e.target.value) || 0 })
                    }
                  />
                  <Input
                    label="Péage (F CFA)"
                    type="number"
                    step="100"
                    value={cor.tollCFA}
                    onChange={(e) =>
                      updateCorridor(cor.id, { tollCFA: Number(e.target.value) || 0 })
                    }
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 5. Statistiques simples */}
      {tab === 'stats' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card padding="lg">
            <p className="text-xs text-slate-500">Trajets publiés (semaine)</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {scheduledOrDoneTrips.length}
            </p>
          </Card>
          <Card padding="lg">
            <p className="text-xs text-slate-500">Réservations enregistrées</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {bookings.length}
            </p>
          </Card>
          <Card padding="lg">
            <p className="text-xs text-slate-500">Taux de remplissage</p>
            <p className="text-2xl font-bold text-primary tabular-nums mt-1">
              {fillRate} %
            </p>
          </Card>
          <Card padding="lg">
            <p className="text-xs text-slate-500">Désistements / annulations</p>
            <p className="text-2xl font-bold text-red-600 tabular-nums mt-1">
              {cancelledBookingsCount}
            </p>
          </Card>
        </div>
      )}

      {/* Modale refus de document */}
      <Modal
        open={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        title={`Refuser : ${rejectModal?.label || ''}`}
      >
        <div className="space-y-4">
          <Input
            label="Motif du refus (visible par le conducteur)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setRejectModal(null)}>
              Annuler
            </Button>
            <Button variant="danger" fullWidth onClick={confirmRejectDoc}>
              Confirmer le refus
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
