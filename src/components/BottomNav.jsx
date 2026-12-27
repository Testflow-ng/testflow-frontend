import { Link, useLocation } from 'react-router-dom';
import { BookOpen, GraduationCap, Home, Radio, Settings } from 'lucide-react';
import { cn } from '../utils/cn.js';
import { useAuth } from '../features/auth/useAuth.js';

const TABS = [
  { to: '/dashboard', label: 'Home', Icon: Home, isMatch: (p) => p === '/dashboard' },
  { to: '/courses', label: 'CBT', Icon: GraduationCap, isMatch: (p) => p.startsWith('/courses') || p.startsWith('/exam') },
  { to: '/live', label: 'Live CBT', Icon: Radio, isMatch: (p) => p.startsWith('/live') },
  { to: '/library', label: 'Library', Icon: BookOpen, isMatch: (p) => p.startsWith('/library') },
];

/** Mobile bottom dock: paper panel, ink active tabs, crisp indigo settings key. */
function BottomNav() {
  const location = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  if (!isAuthenticated || isLoading) return null;

  const currentPath = location.pathname;
  const isSettingsActive = currentPath.startsWith('/settings');

  return (
    <div aria-label="Bottom navigation" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[calc(0.6rem+var(--safe-bottom))] pt-2 sm:px-4 lg:hidden">
      <div className="mx-auto flex w-full max-w-md items-center gap-2">
        <nav aria-label="Main tabs" className="pointer-events-auto flex h-[58px] flex-1 items-center rounded-[16px] border border-border-strong bg-surface p-1 shadow-[var(--shadow-md)]">
          {TABS.map(({ to, label, Icon, isMatch }) => {
            const active = isMatch(currentPath);
            return (
              <Link
                key={to}
                to={to}
                data-tour={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-1 select-none flex-col items-center justify-center gap-0.5 rounded-[11px] px-1 transition-colors',
                  active ? 'bg-[var(--brand-ink)] font-semibold text-[var(--brand-cream)]' : 'font-medium text-muted hover:bg-surface-strong hover:text-foreground-strong',
                )}
              >
                <Icon size={18} aria-hidden="true" className={active ? 'text-[var(--brand-lime)]' : undefined} />
                <span className="max-w-full truncate text-[10px] leading-tight tracking-tight">{label}</span>
              </Link>
            );
          })}
        </nav>

        <Link
          to="/settings"
          data-tour="nav-settings"
          aria-label="Settings"
          aria-current={isSettingsActive ? 'page' : undefined}
          className={cn(
            'pointer-events-auto flex size-[56px] shrink-0 items-center justify-center rounded-[16px] border transition-colors active:scale-95',
            isSettingsActive
              ? 'border-primary bg-primary text-primary-foreground shadow-[2px_2px_0_var(--brand-ink)]'
              : 'border-border-strong bg-surface text-muted shadow-[var(--shadow-md)] hover:text-foreground-strong',
          )}
        >
          <Settings size={20} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default BottomNav;
