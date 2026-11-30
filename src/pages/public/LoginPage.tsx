import { FormEvent, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input, Select } from '@/src/components/ui/Input';
import { Logo } from '@/src/components/ui/Logo';
import { DEMO_OTP_CODE } from '@/src/config';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useToastStore } from '@/src/store/useToastStore';
import { UserGender, UserRoleChoice } from '@/src/types';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { users, currentUserId, loginWithPhone, switchDemoUser, logout } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState<string>('+221 77 ');
  const [otp, setOtp] = useState<string>('');
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [gender, setGender] = useState<UserGender>('M');
  const [roleChoice, setRoleChoice] = useState<UserRoleChoice>('both');
  const [error, setError] = useState<string>('');

  const redirectPath = searchParams.get('redirect');
  const currentUser = users.find((u) => u.id === currentUserId);

  const knownUser = users.find(
    (u) => u.phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '')
  );

  const handlePhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (phone.replace(/\s+/g, '').length < 9) {
      setError('Veuillez saisir un numéro +221 valide.');
      return;
    }
    setStep('otp');
  };

  const handleOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (otp.trim() !== DEMO_OTP_CODE) {
      setError(`Code invalide. Utilisez le code de démo ${DEMO_OTP_CODE}.`);
      return;
    }

    const user = loginWithPhone({
      phone: phone.trim(),
      firstName,
      lastName,
      gender,
      roleChoice,
    });
    showToast(`Bienvenue, ${user.firstName}.`);

    if (redirectPath) {
      navigate(redirectPath);
    } else {
      navigate(user.roleChoice === 'driver' ? '/conducteur' : '/passager');
    }
  };

  const handleQuickSwitch = (userId: string) => {
    switchDemoUser(userId);
    const chosen = users.find((u) => u.id === userId);
    if (chosen) {
      showToast(`Connecté en tant que ${chosen.firstName} ${chosen.lastName}.`);
      if (redirectPath) {
        navigate(redirectPath);
      } else {
        navigate(chosen.roleChoice === 'driver' ? '/conducteur' : '/passager');
      }
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="space-y-3">
        <Logo height={34} />
        <h1 className="text-2xl font-bold text-slate-900">
          Connexion ou inscription
        </h1>
        <p className="text-sm text-slate-600">
          Entrez votre numéro sénégalais pour accéder à vos réservations et trajets.
        </p>
      </div>

      {currentUser && (
        <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <span className="text-slate-500">Compte actif : </span>
            <span className="font-semibold text-slate-900">
              {currentUser.firstName} {currentUser.lastName}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              logout();
              showToast('Session fermée.', 'info');
            }}
          >
            Se déconnecter
          </Button>
        </Card>
      )}

      <Card padding="lg">
        {step === 'phone' ? (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <Input
              label="Numéro de téléphone (+221)"
              type="tel"
              placeholder="+221 77 458 12 30"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={error}
            />

            <div className="space-y-1.5">
              <span className="text-sm font-medium text-slate-800 block">
                Votre usage principal
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'passenger', label: 'Passager' },
                    { value: 'driver', label: 'Conducteur' },
                    { value: 'both', label: 'Les deux' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRoleChoice(opt.value)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                      roleChoice === opt.value
                        ? 'bg-primary-light border-primary text-primary'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {!knownUser && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <Input
                  label="Prénom"
                  placeholder="Ex. Cheikh"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <Input
                  label="Nom"
                  placeholder="Ex. Ndiaye"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
                <div className="sm:col-span-2">
                  <Select
                    label="Profil (pour les trajets femmes uniquement)"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as UserGender)}
                  >
                    <option value="M">Homme</option>
                    <option value="F">Femme</option>
                  </Select>
                </div>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth>
              Recevoir le code OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-primary-light border border-primary-border text-xs text-slate-800">
              Indice de démonstration : saisissez le code{' '}
              <span className="font-mono font-bold text-primary">{DEMO_OTP_CODE}</span> pour
              valider la connexion sur le {phone}.
            </div>

            <Input
              label="Code de vérification à 6 chiffres"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              error={error}
            />

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStep('phone');
                  setError('');
                }}
              >
                Modifier le numéro
              </Button>
              <Button type="submit" variant="primary" fullWidth>
                Valider et continuer
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Sélecteur rapide de profils de démo */}
      <Card padding="md" className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Comptes de démonstration rapides
        </h2>
        <div className="space-y-2">
          {[
            {
              id: 'usr-demo',
              desc: 'Profil masculin · Passager et conducteur vérifié',
            },
            {
              id: 'drv-aminata',
              desc: 'Profil féminin · Conductrice vérifiée (accès trajets femmes uniquement)',
            },
            {
              id: 'pax-awa',
              desc: 'Profil féminin · Passagère régulière',
            },
          ].map((item) => {
            const u = users.find((x) => x.id === item.id);
            if (!u) return null;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => handleQuickSwitch(u.id)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-primary bg-white text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {u.firstName} {u.lastName}
                  </p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <span className="text-xs font-semibold text-primary shrink-0">
                  Utiliser
                </span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
