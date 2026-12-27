import { Database } from 'lucide-react';
import { Badge, Card } from '../../../components/ui/index.js';
import { cn } from '../../../utils/cn.js';

/**
 * An explicit integration boundary for operational data the backend does not expose yet.
 * Shows what is missing, why it matters and the exact contract needed, instead of faking a
 * metric or silently hiding the gap.
 */
function BackendBoundary({
  title = 'Backend data required',
  description,
  method = 'GET',
  endpoint,
  fields = [],
  className,
}) {
  return (
    <Card padding="lg" className={cn('space-y-4 border-dashed', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-strong text-muted">
            <Database size={18} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-base font-bold text-foreground-strong">{title}</h2>
            {description ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
          </div>
        </div>
        <Badge variant="outline">Not in current API</Badge>
      </div>

      {endpoint ? (
        <div className="rounded-xl bg-surface-strong/60 px-3 py-2 font-mono text-xs text-foreground-strong">
          <span className="mr-2 font-bold text-primary">{method}</span>
          {endpoint}
        </div>
      ) : null}

      {fields.length ? (
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {fields.map((field) => {
            const label = typeof field === 'string' ? field : field.label;
            const detail = typeof field === 'string' ? null : field.detail;
            return (
              <li key={label} className="rounded-xl border border-border px-3 py-2">
                <span className="font-semibold text-foreground-strong">{label}</span>
                {detail ? <span className="mt-0.5 block text-xs leading-relaxed text-muted">{detail}</span> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </Card>
  );
}

export default BackendBoundary;
