import { ChangeEvent, FormEvent, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input, Select } from '@/src/components/ui/Input';
import { resetAllDemoData } from '@/src/store/resetDemo';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useToastStore } from '@/src/store/useToastStore';
import { UserGender } from '@/src/types';

export function PassengerProfile() {
  const { users, currentUserId, updateCurrentUserProfile } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = users.find((u) => u.id === currentUserId);
  const [firstName, setFirstName] = useState(currentUser?.firstName || '');
  const [lastName, setLastName] = useState(currentUser?.lastName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [gender, setGender] = useState<UserGender>(currentUser?.gender || 'M');
  const [emergencyName, setEmergencyName] = useState(
    currentUser?.emergencyContactName || ''
  );
  const [emergencyPhone, setEmergencyPhone] = useState(
    currentUser?.emergencyContactPhone || ''
  );
  const [preferWomenOnly, setPreferWomenOnly] = useState(
    Boolean(currentUser?.preferWomenOnly)
  );

  if (!currentUser) return null;

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateCurrentUserProfile({ avatarDataUrl: reader.result });
        showToast('Photo de profil mise à jour.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile({
      firstName: firstName.trim() || currentUser.firstName,
      lastName: lastName.trim() || currentUser.lastName,
      phone: phone.trim() || currentUser.phone,
      gender,
      emergencyContactName: emergencyName.trim() || undefined,
      emergencyContactPhone: emergencyPhone.trim() || undefined,
      preferWomenOnly,
    });
    showToast('Profil enregistré.');
  };

  const handleResetDemo = () => {
    resetAllDemoData();
    showToast('Données de démonstration réinitialisées.');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-100">
          <Avatar
            firstName={currentUser.firstName}
            lastName={currentUser.lastName}
            imageDataUrl={currentUser.avatarDataUrl}
            size="lg"
          />
          <div className="space-y-1.5">
            <p className="text-base font-bold text-slate-900">
              {currentUser.firstName} {currentUser.lastName}
            </p>
            <label className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Upload size={14} strokeWidth={1.75} aria-hidden="true" />
              Changer la photo
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Prénom"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <Input
              label="Nom"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Téléphone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Select
              label="Genre"
              value={gender}
              onChange={(e) => setGender(e.target.value as UserGender)}
            >
              <option value="M">Homme</option>
              <option value="F">Femme</option>
            </Select>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Contact d’urgence (utilisé pour le bouton SOS)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="Nom du contact"
                placeholder="Ex. Fatou Diop"
                value={emergencyName}
                onChange={(e) => setEmergencyName(e.target.value)}
              />
              <Input
                label="Téléphone d’urgence"
                placeholder="+221 77 310 44 89"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
              />
            </div>
          </div>

          {gender === 'F' && (
            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-accent-light border border-[#F2DF99] cursor-pointer">
              <input
                type="checkbox"
                checked={preferWomenOnly}
                onChange={(e) => setPreferWomenOnly(e.target.checked)}
                className="w-4 h-4 accent-[#0C6D50]"
              />
              <span className="text-sm font-medium text-accent-text">
                Privilégier les trajets femmes uniquement par défaut
              </span>
            </label>
          )}

          <Button type="submit" variant="primary" size="md">
            Enregistrer les modifications
          </Button>
        </form>
      </Card>

      <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Réinitialiser la démonstration</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Efface les modifications locales et restaure les 20 trajets, réservations et profils d’origine.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleResetDemo}>
          <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
          Réinitialiser la démo
        </Button>
      </Card>
    </div>
  );
}
