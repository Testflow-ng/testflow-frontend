import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  History,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { cn } from '../utils/cn.js';
import Logo from './Logo.jsx';
import EqualsMenuIcon from './EqualsMenuIcon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { THEME_SWITCHING_ENABLED } from '../theme.js';
import WhatsAppIcon from './icons/WhatsAppIcon.jsx';
import { WHATSAPP_CHANNEL_URL, WHATSAPP_GREEN } from '../constants/social.js';
import { useAuth } from '../features/auth/useAuth.js';
import { useEntitlement } from '../features/billing/useBilling.js';
import { LOGIN_PATH, REGISTER_PATH } from '../features/auth/paths.js';
import { buttonClasses } from './ui/index.js';
import AccountMenu from './AccountMenu.jsx';

function Header() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { data: entitlement } = useEntitlement();
  const isSubscribed = Boolean(entitlement?.adFree);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const authLinks = [
    { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { to: '/post-utme', label: 'Post-UTME', Icon: Zap },
    { to: '/live', label: 'Live CBT', Icon: Users },
    { to: '/courses', label: 'Courses', Icon: TrendingUp },
    { to: '/history', label: 'History', Icon: History },
  ];

  if (['admin', 'super_admin'].includes(user?.role)) {
    authLinks.push({ to: '/admin', label: 'Admin', Icon: ShieldAlert });
  }

  const publicLinks = [
    { to: '/', label: 'Home' },
    { to: '/#how-it-works', label: 'How it works' },
    { to: '/#subjects', label: 'Subjects' },
  ];

  const links = isAuthenticated ? authLinks : publicLinks;

  if (isAuthenticated && !isLoading) {
    return (
      <>
        {/* Mobile Plain App Bar (Signed-in): edge-to-edge, non-floating, clean */}
        <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-border/70 bg-background/95 px-4 backdrop-blur-md pt-[var(--safe-top)] lg:hidden">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 transition-transform active:scale-95"
          >
            <Logo size={26} withWordmark={false} />
            <span className="font-heading text-lg font-bold tracking-tight text-foreground-strong">
              TestFlow
            </span>
          </Link>

          {/* Top Right: Subscribe */}
          <Link
            to="/billing"
            aria-label={isSubscribed ? 'Student Pass' : 'Subscribe to Student Pass'}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-all active:scale-95',
              isSubscribed
                ? 'border border-border-strong bg-surface text-primary'
                : 'border border-primary bg-primary text-white hover:bg-primary-hover',
            )}
          >
            <Sparkles size={13} className={isSubscribed ? 'text-primary' : 'text-lime-300 fill-current'} aria-hidden="true" />
            <span>{isSubscribed ? 'Pass' : 'Subscribe'}</span>
          </Link>
        </header>

        {/* Desktop Header for views without sidebar: flat editorial bar */}
        <header className="sticky top-0 z-50 hidden w-full border-b border-border-strong bg-background/95 backdrop-blur lg:block">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--brand-ink)]">
                <Logo size={20} withWordmark={false} />
              </span>
              <span className="font-heading text-lg font-extrabold tracking-tight text-foreground-strong">TestFlow</span>
            </Link>

            <nav className="flex items-center gap-1 rounded-[10px] border border-border bg-surface p-1">
              {links.map(({ to, label }) => {
                const isActive = location.pathname === to;
                return (
                  <Link
                    key={label}
                    to={to}
                    className={cn(
                      'rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors',
                      isActive ? 'bg-[var(--brand-ink)] text-[var(--brand-cream)]' : 'text-muted hover:text-foreground-strong',
                    )}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <AccountMenu />
            </div>
          </div>
        </header>
      </>
    );
  }

  return (
    /*
      `viewport-fit=cover` lets the page run under the status bar, so the
      header has to add the top inset itself .without it the pill sits behind
      the clock and notch on an installed iPhone PWA.
    */
    <header className="sticky top-0 z-50 w-full px-4 pt-[calc(0.5rem+var(--safe-top))] sm:px-5">
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 bg-background/40 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <div className="relative z-50 mx-auto max-w-6xl overflow-hidden rounded-[14px] border border-border-strong bg-surface shadow-[var(--shadow-sm)]">
        <div className="flex h-14 items-center justify-between gap-3 pl-4 pr-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--brand-ink)]">
              <Logo size={20} withWordmark={false} />
            </span>
            <span className="font-heading text-lg font-extrabold tracking-tight text-foreground-strong">TestFlow</span>
          </Link>

          {!isLoading && (
            <nav className="hidden items-center gap-1 rounded-[10px] border border-border bg-surface-strong/60 p-1 lg:flex">
              {links.map(({ to, label }) => {
                const isActive = location.pathname === to;
                return (
                  <Link
                    key={label}
                    to={to}
                    className={cn(
                      'rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors',
                      isActive ? 'bg-surface text-foreground-strong shadow-xs' : 'text-muted hover:text-foreground-strong',
                    )}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2">
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Follow EDDYRUS MEDIA on WhatsApp"
              title="Follow EDDYRUS MEDIA on WhatsApp"
              className="tf-pressable relative flex size-9 items-center justify-center rounded-[9px] text-white after:absolute after:inset-[-3px] after:content-['']"
              style={{ backgroundColor: WHATSAPP_GREEN }}
            >
              <WhatsAppIcon size={20} />
            </a>

            {!isLoading &&
              (isAuthenticated ? (
                <AccountMenu />
              ) : (
                <div className="hidden items-center gap-2 lg:flex">
                  <Link
                    to={LOGIN_PATH}
                    className="px-3 text-sm font-semibold text-muted transition-colors hover:text-foreground-strong"
                  >
                    Sign in
                  </Link>
                  <Link
                    to={REGISTER_PATH}
                    className={buttonClasses({ size: 'sm', className: 'px-5' })}
                  >
                    Get started
                  </Link>
                </div>
              ))}

            {!isLoading && (
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                data-tour="menu"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
                className="tf-pressable relative flex size-9 items-center justify-center rounded-[9px] border border-border-strong bg-surface text-foreground-strong after:absolute after:inset-[-3px] after:content-[''] active:bg-surface-strong lg:hidden"
              >
                <EqualsMenuIcon size={22} open={menuOpen} />
              </button>
            )}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.div
              key="panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="overflow-hidden lg:hidden"
            >
              <div className="border-t border-border px-3 pb-4 pt-2">
                <nav className="flex flex-col">
                  {links.map(({ to, label }, i) => (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 + i * 0.04, duration: 0.25 }}
                    >
                      <Link
                        to={to}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          'tf-pressable flex min-h-12 items-center rounded-[12px] px-3 text-lg font-semibold tracking-tight active:bg-surface-strong',
                          location.pathname === to
                            ? 'text-foreground-strong'
                            : 'text-muted',
                        )}
                      >
                        {label}
                      </Link>
                    </motion.div>
                  ))}
                </nav>

                {THEME_SWITCHING_ENABLED && (
                  <div className="mt-2 flex items-center justify-between rounded-[12px] bg-surface-strong px-4 py-3">
                    <span className="flex items-center gap-3 text-sm font-semibold text-foreground-strong">
                      <Sun size={18} className="text-muted" />
                      Theme
                    </span>
                    <ThemeToggle />
                  </div>
                )}

                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="mt-2 flex items-center gap-3 rounded-[12px] bg-surface-strong px-4 py-3"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: WHATSAPP_GREEN }}
                  >
                    <WhatsAppIcon size={16} />
                  </span>
                  <span className="text-sm font-semibold text-foreground-strong">
                    Follow EDDYRUS MEDIA
                  </span>
                </a>

                <div className="mt-3 border-t border-border pt-4">
                  {isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className={buttonClasses({
                        variant: 'outline',
                        size: 'lg',
                        fullWidth: true,
                        className: 'gap-2 text-danger',
                      })}
                    >
                      <LogOut size={18} aria-hidden="true" />
                      Sign out
                    </button>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <Link
                        to={LOGIN_PATH}
                        onClick={() => setMenuOpen(false)}
                        className={buttonClasses({
                          variant: 'outline',
                          size: 'lg',
                          fullWidth: true,
                        })}
                      >
                        Sign in
                      </Link>
                      <Link
                        to={REGISTER_PATH}
                        onClick={() => setMenuOpen(false)}
                        className={buttonClasses({
                          size: 'lg',
                          fullWidth: true,
                          className: 'gap-2',
                        })}
                      >
                        Get started
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

export default Header;
