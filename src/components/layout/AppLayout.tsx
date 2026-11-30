import { ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Car, Home, PlusCircle, Search, User as UserIcon } from 'lucide-react';
import { Logo } from '@/src/components/ui/Logo';
import { ToastContainer } from '@/src/components/ui/Toast';
import { useAuthStore } from '@/src/store/useAuthStore';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { users, currentUserId, activeMode } = useAuthStore();
  const currentUser = users.find((u) => u.id === currentUserId);
  const location = useLocation();
  const navigate = useNavigate();

  const spaceHref = activeMode === 'driver' ? '/conducteur' : '/passager';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-slate-900">
      {/* Barre de navigation Desktop (3 zones sobres) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-6">
          {/* Zone 1 : Logo */}
          <Link to="/" className="shrink-0 flex items-center" aria-label="Accueil BOKKO">
            <Logo height={28} />
          </Link>

          {/* Zone 2 : Liens de navigation desktop (1 ligne, sans pilule) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <NavLink
              to="/recherche"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${
                  isActive ? 'text-primary font-semibold' : ''
                }`
              }
            >
              Rechercher
            </NavLink>
            <NavLink
              to="/conducteur/publier"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${
                  isActive ? 'text-primary font-semibold' : ''
                }`
              }
            >
              Publier un trajet
            </NavLink>
            <NavLink
              to="/passager"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${
                  isActive || location.pathname.startsWith('/passager')
                    ? 'text-primary font-semibold'
                    : ''
                }`
              }
            >
              Espace passager
            </NavLink>
            <NavLink
              to="/conducteur"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors ${
                  isActive || location.pathname.startsWith('/conducteur')
                    ? 'text-primary font-semibold'
                    : ''
                }`
              }
            >
              Espace conducteur
            </NavLink>
          </nav>

          {/* Zone 3 : Action principale unique */}
          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate(spaceHref)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {currentUser.firstName} ({activeMode === 'driver' ? 'Conducteur' : 'Passager'})
              </button>
            ) : (
              <Link
                to="/connexion"
                className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors whitespace-nowrap shrink-0"
              >
                Connexion
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Contenu principal */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-10">
        {children}
      </main>

      {/* Pied de page sobre */}
      <footer className="border-t border-slate-200 bg-white pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <Logo height={20} />
            <span>BOKKO – Prototype de démonstration – aucune transaction réelle</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/demande/nouvelle" className="hover:text-slate-900 transition-colors">
              Publier une demande
            </Link>
            <Link to="/connexion" className="hover:text-slate-900 transition-colors">
              Changer de profil
            </Link>
            <Link to="/admin" className="hover:text-slate-900 transition-colors underline underline-offset-2">
              Démo admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Barre de navigation fixe en bas sur mobile (<= 15% hauteur) */}
      <nav
        aria-label="Navigation principale mobile"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 md:hidden grid grid-cols-4 h-16"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium ${
              isActive ? 'text-primary font-semibold' : 'text-slate-600'
            }`
          }
        >
          <Home size={20} strokeWidth={1.75} />
          <span>Accueil</span>
        </NavLink>
        <NavLink
          to="/recherche"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium ${
              isActive ? 'text-primary font-semibold' : 'text-slate-600'
            }`
          }
        >
          <Search size={20} strokeWidth={1.75} />
          <span>Trajets</span>
        </NavLink>
        <NavLink
          to="/conducteur/publier"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium ${
              isActive ? 'text-primary font-semibold' : 'text-slate-600'
            }`
          }
        >
          <PlusCircle size={20} strokeWidth={1.75} />
          <span>Publier</span>
        </NavLink>
        <NavLink
          to={currentUser ? spaceHref : '/connexion'}
          className={() => {
            const inSpace =
              location.pathname.startsWith('/passager') ||
              location.pathname.startsWith('/conducteur');
            return `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium ${
              inSpace ? 'text-primary font-semibold' : 'text-slate-600'
            }`;
          }}
        >
          {activeMode === 'driver' ? (
            <Car size={20} strokeWidth={1.75} />
          ) : (
            <UserIcon size={20} strokeWidth={1.75} />
          )}
          <span>{currentUser ? 'Mon espace' : 'Connexion'}</span>
        </NavLink>
      </nav>

      <ToastContainer />
    </div>
  );
}
