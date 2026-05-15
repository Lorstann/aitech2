import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

const SUBMITTER_NAV = [
  { to: '/submitter', label: 'My Ideas' },
  { to: '/submitter/ideas/new', label: 'Submit Idea' },
];

const ADMIN_NAV = [
  { to: '/evaluator', label: 'Ideas' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/metrics', label: 'Metrics' },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const links = user?.role === 'admin' ? ADMIN_NAV : SUBMITTER_NAV;

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const isActive = (to: string) =>
    location.pathname === to || (to !== '/submitter' && to !== '/evaluator' && location.pathname.startsWith(to));

  return (
    <div className="min-h-screen">
      {/* Top navigation — gradient brand bar */}
      <header className="bg-gradient-brand sticky top-0 z-20 shadow-lg shadow-primary-900/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo + Nav */}
          <div className="flex items-center gap-6">
            <span className="font-extrabold text-white text-base tracking-tight select-none">
              Innovat<span className="text-primary-200 font-semibold">EPAM</span>
            </span>
            <nav className="hidden sm:flex items-center gap-1">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                    isActive(link.to)
                      ? 'bg-white/20 text-white shadow-sm'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* User info + logout */}
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-xs text-white/60 max-w-[200px] truncate">{user.email}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                    user.role === 'admin'
                      ? 'bg-accent-500/30 text-accent-100 ring-1 ring-accent-300/40'
                      : 'bg-white/20 text-white ring-1 ring-white/30'
                  }`}
                >
                  {user.role === 'admin' ? 'Evaluator' : 'Submitter'}
                </span>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="text-xs font-medium text-white/80 hover:text-white px-3 py-1.5 rounded-md border border-white/20 hover:bg-white/10 transition-all"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
