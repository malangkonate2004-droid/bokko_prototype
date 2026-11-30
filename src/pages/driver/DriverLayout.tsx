import { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Badge } from '@/src/components/ui/Badge';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useAuthStore } from '@/src/store/useAuthStore';

interface DriverLayoutProps {
  children: ReactNode;
}

const driverLinks = [
  { to: '/conducteur', label: 'Tableau de bord', end: true },
  { to: '/conducteur/publier', label: 'Publier' },
  { to: '/conducteur/trajets', label: 'Mes trajets' },
  { to: '/conducteur/reservations', label: 'Réservations' },
  { to: '/conducteur/colis', label: 'Colis' },
  { to: '/conducteur/demandes', label: 'Demandes' },
  { to: '/conducteur/revenus', label: 'Revenus' },
  { to: '/conducteur/vehicule', label: 'Véhicule' },
  { to: '/conducteur/documents', label: 'Documents' },
  { to: '/conducteur/avis', label: 'Avis' },
  { to: '/conducteur/messages', label: 'Messages' },
];

export function DriverLayout({ children }: DriverLayoutProps) {
  const { users, currentUserId, activeMode, setActiveMode } = useAuthStore();
  const currentUser = users.find((u) => u.id === currentUserId);
  const navigate = useNavigate();

  if (!currentUser) {
    return (
      <EmptyState
        title="Connexion requise"
        description="Connectez-vous pour gérer vos trajets et réservations conducteur."
        actionLabel="Se connecter"
        onAction={() => navigate('/connexion?redirect=/conducteur')}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Espace conducteur · {currentUser.firstName}
            </h1>
            {currentUser.isVerifiedDriver ? (
              <Badge variant="verified">Vérifié</Badge>
            ) : (
              <Badge variant="neutral">Vérification requise</Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {currentUser.vehicle
              ? `${currentUser.vehicle.brand} ${currentUser.vehicle.model} · ${currentUser.vehicle.plate}`
              : 'Véhicule non renseigné'}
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

      <nav
        aria-label="Menu espace conducteur"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {driverLinks.map((item) => (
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

      <div>{children}</div>
    </div>
  );
}
