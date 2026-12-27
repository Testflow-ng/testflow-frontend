import { cn } from '../../utils/cn.js';

const badgeVariants = {
  primary: 'bg-primary/10 text-primary border-primary/20',
  secondary: 'bg-secondary/10 text-secondary border-secondary/20',
  success: 'bg-success/10 text-score-good border-success/25',
  warning: 'bg-warning/15 text-score-mid border-warning/30',
  danger: 'bg-danger/10 text-score-low border-danger/20',
  info: 'bg-info/10 text-info border-info/20',
  lavender: 'bg-[var(--brand-lavender)] text-primary border-primary/10',
  lime: 'bg-accent text-accent-foreground border-[var(--brand-ink)]/15',
  sage: 'bg-[var(--brand-sage)] text-secondary border-secondary/10',
  outline: 'bg-transparent text-muted border-border',
};

function Badge({ children, variant = 'primary', className, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[6px] border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] transition-colors',
        badgeVariants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;
