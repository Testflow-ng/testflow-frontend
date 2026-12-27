import { Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * One layout for "nothing here yet". Pass `icon` for a specific glyph; otherwise
 * a Solar sparkles mark is used. No mascot is rendered anywhere in the product.
 * `action` is any node (usually a Button). Say what is missing and what to do next.
 */
function EmptyState({ mood, icon: Icon, title, description, action, className }) {
  const Glyph = Icon ?? Sparkles;
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-[14px] border border-dashed border-border-strong bg-surface/60 px-6 py-12 text-center', className)}>
      <span className="flex size-12 items-center justify-center rounded-[10px] border border-border bg-[var(--brand-lavender)] text-primary" aria-hidden={Boolean(mood)}>
        <Glyph size={22} aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground-strong">{title}</h3>
      {description && <p className="mt-1.5 max-w-[40ch] text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default EmptyState;
