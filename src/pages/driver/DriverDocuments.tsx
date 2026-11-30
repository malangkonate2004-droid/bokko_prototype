import { ChangeEvent } from 'react';
import { Upload } from 'lucide-react';
import { Badge } from '@/src/components/ui/Badge';
import { Card } from '@/src/components/ui/Card';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useToastStore } from '@/src/store/useToastStore';
import { DocumentStatus, UserDocument } from '@/src/types';

const docSlots: Array<{ type: UserDocument['type']; label: string }> = [
  { type: 'cni', label: "Carte nationale d'identité (CNI)" },
  { type: 'permis', label: 'Permis de conduire' },
  { type: 'carte_grise', label: 'Carte grise du véhicule' },
  { type: 'photo', label: 'Photo de profil nette' },
];

const statusText: Record<DocumentStatus, string> = {
  missing: 'À envoyer',
  pending: 'En attente de validation',
  approved: 'Validé',
  rejected: 'Refusé',
};

export function DriverDocuments() {
  const { users, currentUserId, uploadDocument } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = users.find((u) => u.id === currentUserId);
  if (!currentUser) return null;

  const handleFileChange = (
    docType: UserDocument['type'],
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        uploadDocument(docType, file.name, reader.result);
        showToast(`Document envoyé (${file.name}). En attente de validation admin.`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Mes documents de vérification</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Vos pièces sont stockées localement sur cet appareil pour la démonstration et validables dans l’espace « Démo admin ».
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {docSlots.map((slot) => {
          const doc = currentUser.documents.find((d) => d.type === slot.type);
          const status: DocumentStatus = doc?.status || 'missing';

          return (
            <Card key={slot.type} padding="md" className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{slot.label}</h3>
                  {doc?.fileName && (
                    <p className="text-xs text-slate-500 mt-0.5">{doc.fileName}</p>
                  )}
                </div>
                <Badge
                  variant={
                    status === 'approved'
                      ? 'verified'
                      : status === 'rejected'
                      ? 'danger'
                      : status === 'pending'
                      ? 'women'
                      : 'neutral'
                  }
                >
                  {statusText[status]}
                </Badge>
              </div>

              {doc?.fileDataUrl && (
                <img
                  src={doc.fileDataUrl}
                  alt={slot.label}
                  className="w-full h-36 object-cover rounded-xl border border-slate-200"
                />
              )}

              {status === 'rejected' && doc?.rejectionReason && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  Motif du refus : {doc.rejectionReason}
                </p>
              )}

              <label className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer transition-colors">
                <Upload size={16} strokeWidth={1.75} aria-hidden="true" />
                {doc?.fileName ? 'Remplacer le fichier' : 'Choisir un fichier'}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileChange(slot.type, e)}
                  className="sr-only"
                />
              </label>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
