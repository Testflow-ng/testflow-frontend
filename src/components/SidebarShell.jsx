import { Link, NavLink } from 'react-router-dom';
import { LogOut, PanelLeftClose, PanelLeftOpen, Search, SlidersHorizontal } from 'lucide-react';
import { cn } from '../utils/cn.js';
import Logo from './Logo.jsx';
import { useSidebar } from '../hooks/useSidebar.js';

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-lime)]';

/**
 * Desktop editorial sidebar (lg and up), shared by every product.
 * Deep ink-green panel, cream type, lime active state, Solar icons.
 * Collapses to an icon rail. Phones keep the header and bottom dock.
 */
function SidebarShell({ items, homeTo = '/dashboard', homeLabel = 'TestFlow dashboard', topSlot, list, settingsTo = '/settings', onLogout, footer }) {
  const { collapsed, toggle } = useSidebar();

  const rowBase = cn(
    'group flex h-10 items-center rounded-[9px] text-[14px] font-medium text-[rgb(246_244_238/0.72)] transition-[background-color,color,transform] duration-150 hover:translate-x-0.5 hover:bg-white/[0.08] hover:text-[var(--brand-cream)] motion-reduce:hover:translate-x-0',
    focusRing,
    collapsed ? 'justify-center' : 'gap-2.5 px-3',
  );

  return (
    <aside
      aria-label="Sidebar"
      data-tour="sidebar"
      style={{ width: 'var(--sidebar-w)' }}
      className="fixed inset-y-0 left-0 z-40 hidden flex-col p-2 transition-[width] duration-200 motion-reduce:transition-none lg:flex"
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] border border-white/10 bg-[var(--brand-ink)] shadow-[var(--shadow-md)]">
        <div className={cn('flex h-[62px] shrink-0 items-center border-b border-white/10', collapsed ? 'justify-center px-2' : 'justify-between pl-4 pr-3')}>
          {!collapsed && (
            <Link to={homeTo} aria-label={homeLabel} className={cn('flex items-center gap-2.5 rounded-[8px]', focusRing)}>
              <span className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--brand-cream)]">
                <Logo size={20} withWordmark={false} />
              </span>
              <span className="font-heading text-[17px] font-extrabold tracking-tight text-[var(--brand-cream)]">TestFlow</span>
            </Link>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className={cn('flex size-8 items-center justify-center rounded-[8px] text-[rgb(246_244_238/0.6)] transition-colors hover:bg-white/10 hover:text-[var(--brand-cream)]', focusRing)}
          >
            {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
          </button>
        </div>

        {!collapsed && topSlot ? <div className="border-b border-white/10 px-3 py-3">{topSlot}</div> : null}

        <nav aria-label="Primary" className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3">
          <ul className="flex flex-col gap-0.5">
            {items.map(({ to, label, Icon, tag, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  data-tour={`nav-${to}`}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) => cn(rowBase, isActive && 'bg-[var(--brand-lime)] font-semibold text-[var(--brand-ink)] hover:bg-[var(--brand-lime)] hover:text-[var(--brand-ink)]')}
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={17} className={cn('shrink-0', isActive ? 'text-[var(--brand-ink)]' : 'text-[rgb(246_244_238/0.55)] group-hover:text-[var(--brand-cream)]')} aria-hidden="true" />
                      {collapsed ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
                      {tag && !collapsed && (
                        <span className={cn('ml-auto rounded-[5px] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em]', isActive ? 'bg-[var(--brand-ink)]/10 text-[var(--brand-ink)]' : 'bg-white/10 text-[var(--brand-lime)]')}>{tag}</span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          {!collapsed && list && (
            <section aria-labelledby="sidebar-list" className="mt-6 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between pl-3 pr-1">
                <h2 id="sidebar-list" className="tf-kicker text-[10px] text-[rgb(246_244_238/0.45)]">
                  {list.title}
                </h2>
                {list.searchTo && (
                  <Link to={list.searchTo} aria-label={list.searchLabel ?? 'Search'} className={cn('flex size-7 items-center justify-center rounded-[7px] text-[rgb(246_244_238/0.55)] hover:bg-white/10 hover:text-[var(--brand-cream)]', focusRing)}>
                    <Search size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>
              {list.entries.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-0.5">
                  {list.entries.map((e) =>
                    e.heading ? (
                      <li key={e.key} className="px-3 pb-1 pt-3 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[rgb(246_244_238/0.4)]">{e.heading}</li>
                    ) : (
                      <li key={e.key}>
                        <NavLink
                          to={e.to}
                          data-kit-entry={e.to}
                          title={e.title ?? e.label}
                          className={({ isActive }) => cn('block truncate rounded-[8px] px-3 py-1.5 text-[13px] text-[rgb(246_244_238/0.66)] transition-colors hover:bg-white/[0.08] hover:text-[var(--brand-cream)]', focusRing, isActive && e.activeStyle !== false && list.highlightActive && 'bg-white/10 font-semibold text-[var(--brand-lime)]')}
                        >
                          {e.label}
                        </NavLink>
                      </li>
                    ),
                  )}
                </ul>
              ) : (
                list.emptyText && <p className="px-3 pt-2 text-[12.5px] leading-5 text-[rgb(246_244_238/0.45)]">{list.emptyText}</p>
              )}
            </section>
          )}
        </nav>

        {!collapsed && (
          <div className="border-t border-white/10 px-4 py-3" aria-hidden="true">
            <p className="font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-[rgb(246_244_238/0.38)]">
              Practise · Track · Pass
            </p>
          </div>
        )}
      </div>

      {footer ?? (
        <div className={cn('flex shrink-0 items-center', collapsed ? 'flex-col justify-center gap-1 py-1' : 'justify-between px-2 py-2')}>
          <Link to={settingsTo} title={collapsed ? 'Settings' : undefined} className={cn('flex h-9 items-center rounded-[8px] text-[13px] font-medium text-[rgb(246_244_238/0.66)] hover:bg-white/10 hover:text-[var(--brand-cream)]', focusRing, collapsed ? 'w-9 justify-center' : 'gap-2 px-2.5')}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            {collapsed ? <span className="sr-only">Settings</span> : 'Settings'}
          </Link>
          {!collapsed && (
            <button type="button" onClick={onLogout} aria-label="Sign out" title="Sign out" className={cn('flex size-8 items-center justify-center rounded-[8px] text-[rgb(246_244_238/0.55)] hover:bg-danger/20 hover:text-white', focusRing)}>
              <LogOut size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

export default SidebarShell;
