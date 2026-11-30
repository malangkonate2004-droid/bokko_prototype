import { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useAuthStore } from '@/src/store/useAuthStore';

interface WorkspaceLayoutProps {
  children: ReactNode;
}

const passengerLinks = [
  { to: '/passager', label: 'Tableau de bord', end: true },
  { to: '/passager/reservations', label: 'Réservations' },
  { to: '/passager/colis', label: 'Colis' },
  { to: '/passager/demandes', label: 'Demandes' },
  { to: '/passager/paiements', label: 'Paiements' },
  { to: '/passager/messages', label: 'Messages' },
  { to: '/passager/avis', label: 'Avis' },
  { to: '/passager/profil', label: 'Profil' },
];

export function PassengerLayout({ children }: WorkspaceLayoutProps) {
  const { users, currentUserId, activeMode, setActiveMode } = useAuthStore();
  const currentUser = users.find((u) => u.id === currentUserId);
  const navigate = useNavigate();

  if (!currentUser) {
    return (
      <EmptyState
        title="Connexion requise"
        description="Connectez-vous avec votre numéro pour accéder à votre espace passager."
        actionLabel="Se connecter"
        onAction={() => navigate('/connexion?redirect=/passager')}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Bascule Mode passager / Mode conducteur en haut de l'espace */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            Espace passager · {currentUser.firstName}
          </h1>
          <p className="text-xs text-slate-500">
            {currentUser.phone} · Note passager {currentUser.passengerRating.toFixed(1).replace('.', ',')}/5
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setActiveMode('passenger');
              navigate('/passager');
            }}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeMode === 'passenger'
                ? 'bg-white text-primary font-semibold border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mode passager
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveMode('driver');
              navigate('/conducteur');
            }}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeMode === 'driver'
                ? 'bg-white text-primary font-semibold border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mode conducteur
          </button>
        </div>
      </div>

      {/* Sous-navigation horizontale */}
      <nav
        aria-label="Menu espace passager"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {passengerLinks.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-primary text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {currentUser.isSuspended && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-3">
          <span>
            Votre compte est temporairement suspendu suite à un signalement. Contactez l’administration.
          </span>
          <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>
            Voir admin
          </Button>
        </div>
      )}

      <div>{children}</div>
    </div>
  );
}
