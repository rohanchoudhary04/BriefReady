import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const primaryNav = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/app/new', label: 'Create New Brief', icon: FilePlus2 },
  { to: '/app/analysis', label: 'AI Analysis', icon: Sparkles },
];

const supportNav = [
  { to: '/app/settings', label: 'Settings', icon: Settings },
  { to: '/app/help', label: 'Help & Support', icon: LifeBuoy },
];

export function Sidebar({ open, onClose }: SidebarProps) {
  const navigate = useNavigate();
  const { user, isAuthenticated, exitSession } = useAuth();

  const handleLogout = async () => {
    await exitSession();
    onClose();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-[#172033]/50 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary sidebar navigation"
        className={cn(
          'fixed top-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r border-[#27344F] bg-[#172033] text-slate-100 transition-transform duration-200 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#27344F] px-4">
          <NavLink
            to="/"
            onClick={onClose}
            className="rounded-lg p-1 transition-colors hover:bg-[#222D44]"
          >
            <BrandMark theme="dark" />
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-[#222D44] hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5">
          <div>
            <p className="mb-2 px-2.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Workspace
            </p>
            <ul className="space-y-1">
              {primaryNav.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[#635BFF] text-white shadow-[var(--shadow-xs)]'
                          : 'text-slate-300 hover:bg-[#222D44] hover:text-white',
                      )
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 px-2.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Preferences &amp; Support
            </p>
            <ul className="space-y-1">
              {supportNav.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[#635BFF] text-white shadow-[var(--shadow-xs)]'
                          : 'text-slate-300 hover:bg-[#222D44] hover:text-white',
                      )
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="shrink-0 border-t border-[#27344F] p-3">
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#222D44]/75 p-2.5">
            <Link
              to="/app/settings"
              onClick={onClose}
              className="flex min-w-0 items-center gap-2.5"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#635BFF] text-xs font-semibold text-white">
                {user.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {user.roleLabel}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-[#172033] hover:text-white cursor-pointer"
              aria-label={isAuthenticated ? 'Sign out' : 'Exit guest demo'}
              title={isAuthenticated ? 'Sign out' : 'Exit guest demo'}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
