import { useRef, useState } from 'react';
import { ArrowRight, BookOpen, Building2, Check, ChevronsUpDown } from 'lucide-react';
import { useDismiss } from './ui/useDismiss.js';
import { cn } from '../utils/cn.js';

/**
 * Workspace switcher for the ink sidebar: cream-on-ink trigger, paper menu.
 */
function ProductSwitcher({ products = [], current = 'student', className }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  useDismiss({ open, onClose: () => setOpen(false), containerRef, triggerRef });

  const active = products.find((p) => p.key === current) ?? products[0];

  const handleSelect = (item) => {
    setOpen(false);
    item.onSelect?.();
  };

  const getBadgeIcon = (key) => (key === 'student' ? <BookOpen size={13} aria-hidden="true" /> : <Building2 size={13} aria-hidden="true" />);
  const getBadgeStyle = (key) => (key === 'student' ? 'bg-[var(--brand-lime)] text-[var(--brand-ink)]' : 'bg-[var(--brand-lavender)] text-primary');

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Switch workspace. Current: ${active?.label}`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'group flex w-full items-center gap-2.5 rounded-[10px] border border-white/12 bg-white/[0.06] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.1]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-lime)]',
          open && 'bg-white/[0.12]',
        )}
      >
        <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-[7px]', getBadgeStyle(active?.key))}>
          {getBadgeIcon(active?.key)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold tracking-tight text-[var(--brand-cream)]">{active?.label}</span>
          <span className="block truncate text-[10.5px] text-[rgb(246_244_238/0.48)]">
            {active?.description || (active?.key === 'student' ? 'Student Practice' : 'Workspace')}
          </span>
        </span>
        <ChevronsUpDown size={13} aria-hidden="true" className="ml-1 shrink-0 text-[rgb(246_244_238/0.45)]" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Workspaces"
          className="absolute left-0 top-full z-50 mt-2 w-64 rounded-[12px] border border-border-strong bg-surface p-1.5 shadow-[var(--shadow-lg)]"
        >
          <div className="px-2.5 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">Workspaces</div>
          <div className="flex flex-col gap-0.5">
            {products.map((item) => {
              const isSelected = item.key === current;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect(item)}
                  className={cn(
                    'group/item flex w-full items-center gap-2.5 rounded-[8px] p-2 text-left transition-colors',
                    isSelected ? 'bg-[var(--brand-lavender)]/70 text-foreground-strong' : 'text-foreground hover:bg-surface-strong',
                  )}
                >
                  <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-[7px]', getBadgeStyle(item.key))}>
                    {getBadgeIcon(item.key)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-foreground-strong">{item.label}</span>
                    <span className="block truncate text-[11px] text-muted">{item.description}</span>
                  </span>
                  {isSelected ? <Check size={14} className="shrink-0 text-primary" aria-hidden="true" /> : <ArrowRight size={13} className="shrink-0 text-muted opacity-0 transition-opacity group-hover/item:opacity-100" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductSwitcher;
