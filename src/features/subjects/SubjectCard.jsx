import { useNavigate } from 'react-router-dom';
import { ArrowRight, Pencil, Star } from 'lucide-react';
import { Badge, IconButton } from '../../components/ui/index.js';
import { cn } from '../../utils/cn.js';
import { useAuth } from '../auth/useAuth.js';
import { subjectMeta } from './subjectMeta.js';
import { useTogglePin } from './useSubjects.js';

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
        'group flex w-full flex-col overflow-hidden rounded-[14px] border border-border bg-surface text-left transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        inert ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-md)]',
      )}
    >
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-[12px]', accent)}>
          <Icon size={23} aria-hidden="true" />
        </span>
        {isAdmin ? (
          <IconButton size="sm" variant="outline" aria-label={`Manage ${subject.title}`} onClick={(e) => { e.stopPropagation(); navigate('/admin/subjects'); }}>
            <Pencil size={15} aria-hidden="true" />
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
            <Star size={15} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <div className="min-w-0 flex-1 px-5 pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted">{subject.code}</span>
          {subject.level && <Badge variant="outline">{subject.level}L</Badge>}
        </div>
        <h3 className="mt-2 line-clamp-2 break-words font-heading text-[1.2rem] font-bold leading-snug tracking-tight text-foreground-strong">
          {subject.title}
        </h3>
        {empty && <p className="mt-2 text-[13px] leading-relaxed text-muted">We are adding content for this subject. Check back soon.</p>}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border bg-surface-strong/35 px-5 py-3">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
          {empty ? 'No questions yet' : `${count} questions`}
        </span>
        {!inert && (
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary">
            {empty && isAdmin ? 'Manage' : 'Start practice'}
            <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </div>
  );
}

export default SubjectCard;
