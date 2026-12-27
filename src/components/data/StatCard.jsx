import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import CountUp from '../ui/CountUp.jsx';

const tones = {
  primary: 'bg-[var(--brand-lavender)] text-primary',
  success: 'bg-success/10 text-score-good',
  accent: 'bg-accent text-accent-foreground',
  sage: 'bg-[var(--brand-sage)] text-secondary',
  warning: 'bg-warning/15 text-score-mid',
};

/** A number with a small label, an optional icon and a trend (`trend` = signed percentage points). */
function StatCard({ label, value, icon: Icon, tone = 'primary', trend, trendLabel, className }) {
  const up = trend > 0;
  const flat = trend === 0 || trend == null;
  const TrendIcon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <div className={cn('rounded-[14px] border border-border bg-surface p-5 transition-colors hover:border-border-strong', className)}>
      <div className="flex items-start justify-between gap-3">
        {Icon ? (
          <span className={cn('flex size-9 items-center justify-center rounded-[10px]', tones[tone])}>
            <Icon size={18} aria-hidden="true" />
          </span>
        ) : (
          <span />
        )}
        {trend != null && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-[6px] px-2 py-0.5 font-mono text-[10px] font-semibold',
              flat ? 'bg-surface-strong text-muted' : up ? 'bg-success/10 text-score-good' : 'bg-danger/10 text-score-low',
            )}
          >
            <TrendIcon size={13} aria-hidden="true" />
            {Math.abs(trend)}%
            <span className="sr-only">{flat ? 'no change' : up ? 'up' : 'down'}</span>
          </span>
        )}
      </div>
      <p className="mt-4 font-heading text-[1.9rem] font-extrabold leading-none tracking-tight tabular-nums text-foreground-strong">
        {typeof value === 'number' ? (
          <CountUp value={value} />
        ) : /^\d+%$/.test(String(value)) ? (
          <CountUp value={parseInt(value, 10)} suffix="%" />
        ) : (
          value
        )}
      </p>
      <p className="mt-1.5 text-sm font-medium text-muted">{label}</p>
      {trendLabel && <p className="mt-0.5 text-xs leading-relaxed text-muted">{trendLabel}</p>}
    </div>
  );
}

export default StatCard;
