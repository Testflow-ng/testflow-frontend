import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Check, Pencil, Star } from 'lucide-react';
import { Badge, IconButton } from '../../components/ui/index.js';
import { ICON } from '../../components/ui/iconProps.js';
import { cn } from '../../utils/cn.js';
import { useAuth } from '../auth/useAuth.js';
import { subjectMeta } from './subjectMeta.js';
import { useTogglePin } from './useSubjects.js';
import { libraryApi } from '../library/api.js';
import { courseSlugFromCode } from '../library/courseSlug.js';

/** Subject tile. Whole card starts practice; pin (students) or manage (admins) sits in the corner and never starts an exam. */
function SubjectCard({ subject, onSelect }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { mutate: togglePin, isPending: isPinning } = useTogglePin();
  const { Icon, accent } = subjectMeta(subject.code);
  const count = subject.questionCount ?? 0;
  const empty = count === 0;
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);
  const isPinned = user?.pinnedSubjects?.includes(subject.id);
  const inert = empty && !isAdmin;
  const [notifyState, setNotifyState] = useState('idle'); // idle | sending | sent | error

  const notify = async (e) => {
    e.stopPropagation();
    if (notifyState === 'sending' || notifyState === 'sent') return;
    setNotifyState('sending');
    try {
      const slug = courseSlugFromCode(subject.code);
      if (!slug) throw new Error('Unknown course code');
      await libraryApi.requestMaterial(slug, {
        materialType: 'questions',
        message: `Notify me when practice questions for ${subject.code} are added.`,
        ...(user?.fullName ? { name: user.fullName } : {}),
        ...(user?.email ? { email: user.email } : {}),
      });
      setNotifyState('sent');
    } catch {
      setNotifyState('error');
    }
  };

  const open = () => !inert && onSelect(subject);

  return (
    <div
      role="button"
      tabIndex={inert ? -1 : 0}
      aria-disabled={inert || undefined}
      aria-label={empty ? `${subject.title}: no questions yet` : `Set up ${subject.title} practice`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
      className={cn(
        'group flex w-full flex-col gap-4 rounded-[20px] border border-border bg-surface p-5 text-left transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        inert ? 'cursor-not-allowed opacity-60' : 'tf-pressable cursor-pointer [@media(hover:hover)]:hover:border-border-strong [@media(hover:hover)]:hover:bg-surface-strong',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-2xl', accent)}>
          <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
        </span>
        {isAdmin ? (
          <IconButton size="sm" variant="outline" aria-label={`Manage ${subject.title}`} onClick={(e) => { e.stopPropagation(); navigate('/admin/subjects'); }}>
            <Pencil {...ICON} />
          </IconButton>
        ) : (
          <IconButton
            size="sm"
            variant={isPinned ? 'accent' : 'outline'}
            disabled={isPinning}
            aria-pressed={Boolean(isPinned)}
            aria-label={isPinned ? `Unpin ${subject.title}` : `Pin ${subject.title}`}
            onClick={(e) => { e.stopPropagation(); togglePin(subject.id); }}
          >
            <Star {...ICON} className={cn(isPinned && 'fill-current')} />
          </IconButton>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">{subject.code}</span>
          {subject.level && <Badge variant="outline">{subject.level}L</Badge>}
        </div>
        <h3 className="mt-1 line-clamp-2 break-words font-heading text-[1.05rem] font-bold leading-snug tracking-tight text-foreground-strong">
          {subject.title}
        </h3>
        {empty && (
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            No questions yet. Tap Notify me and we will email you when practice questions land.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <Badge variant={empty ? 'outline' : 'sage'}>{empty ? 'Empty' : `${count} questions`}</Badge>
        {empty && !isAdmin ? (
          <button
            type="button"
            onClick={notify}
            disabled={notifyState === 'sending' || notifyState === 'sent'}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[13px] font-bold text-primary transition-colors hover:border-border-strong disabled:opacity-70"
            aria-live="polite"
          >
            {notifyState === 'sent' ? <Check {...ICON} /> : <Bell {...ICON} />}
            {notifyState === 'sent'
              ? 'You are on the list'
              : notifyState === 'sending'
                ? 'Adding you…'
                : notifyState === 'error'
                  ? 'Did not send. Tap to retry'
                  : 'Notify me'}
          </button>
        ) : (
          !inert && (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary">
              {empty && isAdmin ? 'View management' : 'Start practice'}
              <ArrowRight {...ICON} className="transition-transform [@media(hover:hover)]:group-hover:translate-x-0.5" />
            </span>
          )
        )}
      </div>
    </div>
  );
}

export default SubjectCard;
