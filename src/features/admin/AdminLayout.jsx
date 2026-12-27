import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '../../utils/cn.js';
import { useAuth } from '../auth/useAuth.js';
import { adminNavFor } from './adminNav.js';

/** Wraps every /admin page. On desktop the sidebar is the menu; on phones this scrolling strip is. */
function AdminLayout() {
  const { user } = useAuth();
  const items = adminNavFor(user?.role);

  return (
    <>
      <nav aria-label="Admin sections" className="sticky top-0 z-30 -mb-px border-b border-border-strong bg-background/95 backdrop-blur lg:hidden">
        <ul className="flex gap-1.5 overflow-x-auto px-4 py-2.5">
          {items.map(({ to, label, end }) => (
            <li key={to} className="shrink-0">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) => cn('inline-flex h-9 items-center rounded-[8px] border px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary', isActive ? 'border-[var(--brand-ink)] bg-[var(--brand-ink)] text-[var(--brand-cream)]' : 'border-border bg-surface text-muted')}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </>
  );
}

export default AdminLayout;
