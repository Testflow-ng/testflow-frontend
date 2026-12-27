import { CircleDashed } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { STATUS } from './statusMap.js';

const tones = {
  success: 'bg-success/10 text-score-good border-success/25',
  warning: 'bg-warning/15 text-score-mid border-warning/30',
  danger: 'bg-danger/10 text-score-low border-danger/25',
  info: 'bg-[var(--brand-lavender)] text-primary border-primary/10',
  neutral: 'bg-surface-strong text-muted border-border',
};

/** `status` is a key of STATUS (unknown keys fall back to a neutral badge). `label` overrides the text. */
function StatusBadge({ status, label, className }) {
  const cfg = STATUS[status] ?? { label: String(status), tone: 'neutral', icon: CircleDashed };
  const Icon = cfg.icon;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.04em]', tones[cfg.tone], className)}>
      <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      {label ?? cfg.label}
    </span>
  );
}

export default StatusBadge;
