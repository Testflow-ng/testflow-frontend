import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronRight, Compass, CreditCard, HelpCircle, Lock, LogOut, MessageSquare, Moon, Receipt, Shield, User } from 'lucide-react';
import { useAuth } from '../auth/useAuth.js';
import { Avatar, Badge, Button, ConfirmDialog } from '../../components/ui/index.js';
import ThemeToggle from '../../components/ThemeToggle.jsx';
import { THEME_SWITCHING_ENABLED } from '../../theme.js';
import Screen, { PageHeader } from '../../components/layout/Screen.jsx';
import { cn } from '../../utils/cn.js';
import { useTour } from '../tour/TourContext.js';

function SettingsPage() {
  const { user, logout } = useAuth();
  const [confirmOut, setConfirmOut] = useState(false);
  const { start: startTour } = useTour();

  return (
    <Screen width="xl">
      <PageHeader back="/profile" title="Settings" subtitle="Your account, plan and preferences." />

      <div className="mt-7 grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="overflow-hidden rounded-[16px] border border-[var(--brand-ink)] bg-[var(--brand-ink)] p-5 text-[var(--brand-cream)]">
            <div className="flex items-center gap-3">
              <Avatar name={user.fullName} src={user.avatarUrl} size="md" />
              <div className="min-w-0">
                <p className="truncate font-heading text-[17px] font-bold tracking-tight text-white">{user.fullName}</p>
                <p className="truncate text-xs text-[rgba(246,244,238,0.6)]">{user.email}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="lime">{user.role?.replace('_', ' ') || 'student'}</Badge>
              {user.username && <Badge variant="outline" className="border-white/20 text-[rgba(246,244,238,0.7)]">@{user.username}</Badge>}
            </div>
            <Link to="/profile" className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--brand-lime)] hover:underline">
              View and edit profile <ChevronRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <Button
            variant="outline"
            size="lg"
            className="w-full border-danger/30 text-danger hover:bg-danger/5"
            onClick={() => setConfirmOut(true)}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </Button>
          <p className="px-1 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-muted">TestFlow v1.0 · Eddyrus Media</p>
        </aside>

        <div className="min-w-0 space-y-6">
          <SettingsGroup title="Plan">
            <SettingsRow icon={CreditCard} label="Plans: Plus & Pro" note="Your pass and what it includes" to="/billing" />
            <SettingsRow icon={Receipt} label="Invoices & receipts" note="Payment history" to="/billing/invoices" />
          </SettingsGroup>

          <SettingsGroup title="Preferences">
            {THEME_SWITCHING_ENABLED && (
              <div className="flex min-h-[3.75rem] items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3">
                  <IconChip Icon={Moon} />
                  <div>
                    <p className="text-[14px] font-medium text-foreground-strong">Dark mode</p>
                    <p className="text-xs text-muted">Appearance</p>
                  </div>
                </div>
                <ThemeToggle />
              </div>
            )}
            <SettingsRow icon={Bell} label="Notifications" note="Choose what reaches you" to="/settings/notifications" />
          </SettingsGroup>

          <SettingsGroup title="Account">
            <SettingsRow icon={User} label="Edit profile" note="Name, username, photo" to="/profile" />
            <SettingsRow icon={Lock} label="Change password" note="Security" to="/profile#security" />
            <SettingsRow icon={Shield} label="Privacy" note="How your data is handled" to="/privacy" />
          </SettingsGroup>

          <SettingsGroup title="Support">
            <SettingsRow icon={Compass} label="Take the tour again" note="A 30-second orientation" onClick={startTour} />
            <SettingsRow icon={HelpCircle} label="Help center" note="Answers and guides" to="/help" />
            <SettingsRow icon={MessageSquare} label="Send feedback" note="Tell the team what to improve" to="/settings/feedback" />
          </SettingsGroup>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOut}
        onOpenChange={setConfirmOut}
        title="Sign out?"
        description="You will need to sign in again to take exams."
        confirmLabel="Sign out"
        tone="danger"
        onConfirm={logout}
      />
    </Screen>
  );
}

function IconChip({ Icon }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-surface-strong text-muted">
      <Icon size={17} aria-hidden="true" />
    </span>
  );
}

function SettingsGroup({ title, children }) {
  return (
    <section className="w-full min-w-0">
      <h2 className="mb-2 px-1 tf-kicker text-muted">{title}</h2>
      <div className="w-full min-w-0 divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-surface">
        {children}
      </div>
    </section>
  );
}

function SettingsRow({ icon: Icon, label, note, to, onClick }) {
  const content = (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <IconChip Icon={Icon} />
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-medium text-foreground-strong">{label}</span>
          {note && <span className="mt-0.5 block truncate text-xs text-muted">{note}</span>}
        </span>
      </div>
      <ChevronRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </>
  );
  const cls = 'group flex min-h-[3.75rem] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-strong/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary';
  if (to) return <Link to={to} className={cn(cls)}>{content}</Link>;
  return <button type="button" onClick={onClick} className={cls}>{content}</button>;
}

export default SettingsPage;
