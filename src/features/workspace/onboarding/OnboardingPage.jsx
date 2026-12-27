import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  ImageIcon,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Banner, Button, Field, IconButton, Input, Spinner, useToast } from '../../../components/ui/index.js';
import DomainCard from '../../../components/everybody/DomainCard.jsx';
import ImageField from '../../../components/everybody/ImageField.jsx';
import Logo from '../../../components/Logo.jsx';
import { useAuth } from '../../auth/useAuth.js';
import { wsApi } from '../api.js';
import { OrgContext } from '../OrgContext.js';
import PayoutCard from '../PayoutCard.jsx';
import { useOrganizations } from '../useWorkspace.js';
import { cn } from '../../../utils/cn.js';

const HOST = 'testflow.com.ng';
const STEPS = [
  { label: 'Name', title: 'Name your CBT', hint: 'What students see on the door.' },
  { label: 'Logo', title: 'Add your mark', hint: 'A simple logo for the header and share card.' },
  { label: 'Domain', title: 'Choose your address', hint: 'Free subdomain, or bring your own domain.' },
  { label: 'Wallet', title: 'Set up payouts', hint: 'Where student payments land. Optional for now.' },
];

const slugify = (v) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);

/** First-time setup for Testflow for Everyone: a short, calm four-step launch flow. */
function OnboardingPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const orgs = useOrganizations();
  if (isLoading || orgs.isLoading) return <BootSkeleton />;
  if (!isAuthenticated) return <Navigate to="/everybody/register" replace />;
  return <Wizard existing={Array.isArray(orgs.data) ? orgs.data[0] : null} />;
}

function BootSkeleton() {
  return (
    <main className="grid min-h-svh bg-background lg:grid-cols-[400px_minmax(0,1fr)]">
      <div className="hidden bg-[var(--brand-ink)] lg:block" />
      <div className="mx-auto flex w-full max-w-[42rem] flex-col justify-center px-6 py-16">
        <div className="h-4 w-24 rounded-[4px] bg-surface-strong" />
        <div className="mt-4 h-10 w-2/3 rounded-[8px] bg-surface-strong" />
        <div className="mt-8 h-12 w-full rounded-[10px] bg-surface-strong" />
        <div className="mt-3 h-12 w-full rounded-[10px] bg-surface-strong" />
      </div>
    </main>
  );
}

function Wizard({ existing }) {
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [org, setOrg] = useState(existing);
  const [name, setName] = useState(existing?.name ?? '');
  const [slug, setSlug] = useState(existing?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(existing));
  const [avail, setAvail] = useState(existing ? { available: true } : null);
  const [logo, setLogo] = useState('');
  const [custom, setCustom] = useState('');
  const [domain, setDomain] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const onName = (v) => {
    setName(v);
    setAvail(null);
    if (!slugTouched) setSlug(slugify(v));
  };
  const onSlug = (v) => {
    setSlug(slugify(v));
    setSlugTouched(true);
    setAvail(null);
  };

  useEffect(() => {
    if (org || slug.length < 3) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const res = await wsApi.checkSubdomain(slug);
        if (live) setAvail(res);
      } catch (e) {
        if (live) setAvail({ available: false, reason: e.message });
      }
    }, 450);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [slug, org]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [step, reduceMotion]);

  const next = () => {
    setError(null);
    setStep((s) => s + 1);
  };
  const back = () => {
    if (busy || step === 0) return;
    setError(null);
    setStep((s) => s - 1);
  };
  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const saveName = () =>
    run(async () => {
      let current = org;
      if (!current) {
        current = await wsApi.createOrg({ name: name.trim(), slug });
        await wsApi.addDomain(current.id, { type: 'subdomain', hostname: `${slug}.${HOST}` });
      } else if (current.name !== name.trim()) {
        current = await wsApi.updateOrg(current.id, { name: name.trim() });
      }
      setOrg(current);
      qc.invalidateQueries({ queryKey: ['ws'] });
      next();
    });

  const saveLogo = () =>
    run(async () => {
      const site = await wsApi.site(org.id);
      await wsApi.saveSite(org.id, { brand: { ...site?.brand, name: name.trim(), logoUrl: logo } });
      next();
    });

  const saveDomain = () =>
    run(async () => {
      setDomain(await wsApi.addDomain(org.id, { type: 'custom', hostname: custom.trim().toLowerCase() }));
    });

  const finish = () =>
    run(async () => {
      try {
        await wsApi.publishSite(org.id);
      } catch {
        /* publishing can wait; the workspace will remind them */
      }
      qc.invalidateQueries({ queryKey: ['ws'] });
      toast.success('Your CBT is ready', `${name.trim()} is set up.`);
      navigate('/workspace', { replace: true });
    });

  const canName = name.trim().length >= 2 && slug.length >= 3 && (org || avail?.available);
  const checking = !org && slug.length >= 3 && !avail;

  const actions = [
    { label: 'Continue', onClick: saveName, disabled: !canName },
    { label: 'Continue', onClick: saveLogo, disabled: !logo, skip: { label: 'Skip for now', onClick: next } },
    domain
      ? { label: 'Continue', onClick: next }
      : {
          label: 'Add domain',
          onClick: saveDomain,
          disabled: !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(custom.trim().toLowerCase()),
          skip: { label: 'Skip for now', onClick: next },
        },
    { label: 'Finish setup', onClick: finish, skip: { label: 'Skip for now', onClick: finish } },
  ][step];

  const meta = STEPS[step];
  const previewName = name.trim() || 'Your CBT';
  const previewSlug = slug || 'yourname';
  const previewDomain = domain?.hostname || custom.trim().toLowerCase() || `${previewSlug}.${HOST}`;
  const initial = previewName.slice(0, 1).toUpperCase();
  const motionProps = reduceMotion
    ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
      };

  return (
    <main className="min-h-svh bg-background lg:grid lg:grid-cols-[400px_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-[var(--brand-ink)] text-[var(--brand-cream)] lg:flex lg:flex-col lg:justify-between lg:p-8">
        <div className="pointer-events-none absolute inset-0 opacity-[0.08]" aria-hidden="true">
          <div className="absolute -left-24 top-20 size-72 rounded-full border border-[var(--brand-lime)]" />
          <div className="absolute -right-24 top-48 size-80 rounded-full border border-[var(--brand-cream)]" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-[9px] bg-[var(--brand-cream)]">
              <Logo size={22} withWordmark={false} />
            </span>
            <div>
              <p className="font-heading text-[17px] font-extrabold tracking-tight text-white">TestFlow</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--brand-lime)]">For Everyone</p>
            </div>
          </div>

          <p className="mt-10 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--brand-lime)]">Launch your CBT</p>
          <h2 className="mt-3 max-w-[14ch] font-heading text-[2.2rem] font-extrabold leading-[0.98] tracking-[-0.04em] text-white">
            Four calm steps to your own exam platform.
          </h2>

          <ol className="mt-9 space-y-1">
            {STEPS.map((s, i) => {
              const done = i < step;
              const active = i === step;
              return (
                <li key={s.label}>
                  <button
                    type="button"
                    onClick={() => done && !busy && setStep(i)}
                    disabled={!done || busy}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-lime)]',
                      active && 'bg-white/[0.08]',
                      done && 'cursor-pointer hover:bg-white/[0.06]',
                      !done && !active && 'cursor-default',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-[7px] border font-mono text-[10px] font-semibold transition-all',
                        done && 'border-[var(--brand-lime)] bg-[var(--brand-lime)] text-[var(--brand-ink)]',
                        active && 'border-[var(--brand-lime)] bg-transparent text-[var(--brand-lime)]',
                        !done && !active && 'border-white/20 text-white/40',
                      )}
                    >
                      {done ? <Check size={13} aria-hidden="true" /> : String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0">
                      <span className={cn('block text-[14px] font-semibold', active || done ? 'text-white' : 'text-white/45')}>{s.label}</span>
                      {active && <span className="mt-0.5 block text-[11.5px] text-white/55">{s.hint}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="relative z-10 mt-8">
          <motion.div layout={!reduceMotion} className="overflow-hidden rounded-[16px] border border-white/12 bg-white/[0.06] backdrop-blur-sm">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <span className="flex gap-1" aria-hidden="true">
                <i className="size-1.5 rounded-full bg-white/25" />
                <i className="size-1.5 rounded-full bg-white/25" />
                <i className="size-1.5 rounded-full bg-[var(--brand-lime)]" />
              </span>
              <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-[6px] bg-black/15 px-2 py-1 font-mono text-[10px] text-white/65">
                <Globe size={11} aria-hidden="true" /> <span className="truncate">{previewDomain}</span>
              </span>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-3">
                {logo ? (
                  <img src={logo} alt="" className="size-10 rounded-[9px] object-cover" />
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-[9px] bg-[var(--brand-lime)] font-heading text-lg font-extrabold text-[var(--brand-ink)]">
                    {initial}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-heading text-[16px] font-bold tracking-tight text-white">{previewName}</p>
                  <p className="font-mono text-[10px] text-white/45">Online exams, your way</p>
                </div>
              </div>
              <div className="mt-4 grid gap-2">
                {['Mathematics mock', 'English test', 'Biology quiz'].map((title, i) => (
                  <div key={title} className="flex items-center justify-between rounded-[8px] border border-white/10 bg-black/10 px-3 py-2">
                    <span className="text-[11.5px] font-medium text-white/85">{title}</span>
                    <span className="font-mono text-[10px] text-[var(--brand-lime)]">{[40, 25, 32][i]} Q</span>
                  </div>
                ))}
              </div>
              {step === 3 && (
                <div className="mt-3 flex items-center gap-2 rounded-[8px] border border-[var(--brand-lime)]/25 bg-[var(--brand-lime)]/10 px-3 py-2 text-[11px] text-[var(--brand-cream)]">
                  <Wallet size={13} className="text-[var(--brand-lime)]" aria-hidden="true" />
                  {org?.payout?.status === 'active' ? 'Payout account connected' : 'Payouts are optional — add them when you charge'}
                </div>
              )}
            </div>
          </motion.div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-white/40">
            <Sparkles size={11} aria-hidden="true" /> Everything can be changed later inside your workspace.
          </p>
        </div>
      </aside>

      <section className="flex min-h-svh min-w-0 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 sm:px-8 lg:hidden">
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <IconButton aria-label="Back" size="sm" variant="ghost" disabled={busy} onClick={back}>
                <ArrowLeft size={20} aria-hidden="true" />
              </IconButton>
            ) : null}
            <span className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--brand-ink)]">
              <Logo size={18} withWordmark={false} />
            </span>
            <span className="font-heading text-[16px] font-extrabold tracking-tight text-foreground-strong">TestFlow</span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">Step {step + 1} / {STEPS.length}</span>
        </header>

        <div className="mx-auto flex w-full max-w-[42rem] flex-1 flex-col px-4 pb-6 pt-5 sm:px-8 sm:pb-10 sm:pt-8">
          <div className="hidden items-center justify-between lg:flex">
            <button
              type="button"
              onClick={back}
              disabled={step === 0 || busy}
              className="inline-flex items-center gap-2 rounded-[8px] px-2 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted transition-colors hover:text-foreground-strong disabled:invisible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft size={14} aria-hidden="true" /> Back
            </button>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
              {meta.label} · {step + 1} of {STEPS.length}
            </span>
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-[3px] bg-surface-strong lg:mt-3" aria-hidden="true">
            <div
              className="h-full rounded-[3px] bg-primary transition-[width] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>

          <div className="flex flex-1 flex-col justify-center py-6 sm:py-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={step} {...motionProps}>
                <div className="mb-7">
                  <p className="tf-kicker text-primary">{meta.label}</p>
                  <h1 className="mt-2 font-heading text-[2.05rem] font-extrabold leading-[1.02] tracking-[-0.04em] text-foreground-strong sm:text-[2.5rem]">
                    {step === 0 && user?.fullName ? (
                      <>
                        What is your CBT called, <span className="break-words">{user.fullName.split(' ')[0]}</span>?
                      </>
                    ) : step === 0 ? (
                      'What is your CBT called?'
                    ) : step === 1 ? (
                      <>
                        Add your <span className="tf-accent font-normal">mark.</span>
                      </>
                    ) : step === 2 ? (
                      <>
                        Choose your <span className="tf-accent font-normal">address.</span>
                      </>
                    ) : (
                      <>
                        Set up <span className="tf-accent font-normal">payouts.</span>
                      </>
                    )}
                  </h1>
                  <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-muted">
                    {step === 0
                      ? 'This is the name your students see on their portal and exam links.'
                      : step === 1
                        ? 'It appears in the portal header and when your link is shared.'
                        : step === 2
                          ? `You already have ${slug || 'yourname'}.${HOST}. A custom domain is optional.`
                          : 'Where students’ payments go. Skip it if you are not charging yet.'}
                  </p>
                </div>

                {error && <Banner variant="danger" className="mb-5">{error}</Banner>}

                <div className="space-y-5">
                  {step === 0 && (
                    <>
                      <Field label="Name of your CBT">
                        <Input
                          value={name}
                          onChange={(e) => onName(e.target.value)}
                          placeholder="Grace CBT"
                          maxLength={60}
                          autoFocus
                          autoComplete="organization"
                          enterKeyHint="next"
                        />
                      </Field>
                      <Field label="Your address" hint={org ? undefined : 'Made from your name. Letters, numbers and dashes. You can change it.'}>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <Input
                            value={slug}
                            onChange={(e) => onSlug(e.target.value)}
                            aria-label="Address"
                            placeholder="grace"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                          <span className="shrink-0 font-mono text-[12px] text-muted">.{HOST}</span>
                        </div>
                      </Field>
                      <div className="min-h-6" aria-live="polite">
                        {checking && (
                          <p className="flex items-center gap-2 text-sm text-muted">
                            <Spinner size="sm" /> Checking {slug}.{HOST}
                          </p>
                        )}
                        {avail?.available && (
                          <p className="flex items-center gap-1.5 text-sm font-semibold text-score-good">
                            <span className="flex size-5 items-center justify-center rounded-[5px] bg-success/15"><Check size={12} aria-hidden="true" /></span>
                            {slug}.{HOST} is yours
                          </p>
                        )}
                        {avail && !avail.available && (
                          <p className="text-sm font-semibold text-score-low">{avail.reason ?? 'That address is taken.'}</p>
                        )}
                      </div>
                    </>
                  )}

                  {step === 1 && (
                    <OrgContext.Provider value={{ org, orgId: org.id }}>
                      <div className="rounded-[14px] border border-border bg-surface p-5">
                        <ImageField label="Logo" value={logo} onChange={setLogo} upload={(f) => wsApi.uploadSiteImage(org.id, f)} />
                      </div>
                      {!logo && (
                        <p className="flex items-center gap-2 text-xs text-muted">
                          <ImageIcon size={14} aria-hidden="true" /> No logo? We will use a clean monogram with your initial until you add one.
                        </p>
                      )}
                    </OrgContext.Provider>
                  )}

                  {step === 2 && (
                    <>
                      <OrgContext.Provider value={{ org, orgId: org.id }}>
                        {domain ? (
                          <DomainCard domain={domain} />
                        ) : (
                          <Field label="Your domain" hint="For example exams.mybrand.com. You can add this later.">
                            <Input
                              value={custom}
                              onChange={(e) => setCustom(e.target.value)}
                              placeholder="exams.mybrand.com"
                              inputMode="url"
                              autoCapitalize="none"
                              autoCorrect="off"
                              spellCheck={false}
                            />
                          </Field>
                        )}
                      </OrgContext.Provider>
                      <div className="flex items-center gap-3 rounded-[12px] border border-border bg-surface p-4">
                        <span className="flex size-9 items-center justify-center rounded-[9px] bg-success/10 text-score-good"><Check size={16} aria-hidden="true" /></span>
                        <div>
                          <p className="text-sm font-semibold text-foreground-strong">{slug || 'yourname'}.{HOST}</p>
                          <p className="text-xs text-muted">Included free with every workspace · active now</p>
                        </div>
                      </div>
                    </>
                  )}

                  {step === 3 && (
                    <OrgContext.Provider value={{ org, orgId: org.id }}>
                      <div className="rounded-[14px] border border-border bg-surface p-5 sm:p-6">
                        <PayoutCard org={org} bare />
                      </div>
                    </OrgContext.Provider>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-background/95 px-4 pb-[calc(0.85rem+var(--safe-bottom))] pt-3 backdrop-blur sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-0 lg:backdrop-blur-none">
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                {actions.skip ? (
                  <Button variant="ghost" size="lg" className="w-full sm:w-auto" onClick={actions.skip.onClick} disabled={busy}>
                    {actions.skip.label}
                  </Button>
                ) : (
                  <span className="hidden text-xs text-muted lg:block">You can change all of this later in your workspace.</span>
                )}
              </div>
              <Button
                size="lg"
                className="w-full sm:w-auto sm:px-7"
                loading={busy}
                disabled={actions.disabled}
                onClick={actions.onClick}
                trailingIcon={<ArrowRight size={16} aria-hidden="true" />}
              >
                {actions.label}
              </Button>
            </div>
            <p className="mt-2 text-center text-xs text-muted sm:hidden">You can change all of this later in your workspace.</p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default OnboardingPage;
