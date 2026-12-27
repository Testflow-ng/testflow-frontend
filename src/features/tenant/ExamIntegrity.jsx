import { ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui/index.js';
import { strictExamRules, watermarkText } from './examIntegrity.js';

/**
 * Diagonal candidate watermark over a strict sitting. Honest limit: this
 * cannot stop screenshots (the OS owns the screen) or a photo of it. It
 * deters casual sharing and identifies whose sitting a leaked image came from.
 */
export function ExamWatermark({ name, email, attemptId }) {
  const text = watermarkText({ name, email, attemptId });
  if (!text) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none">
      <div className="grid h-full grid-cols-2 content-around justify-items-center sm:grid-cols-3">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className="-rotate-[24deg] whitespace-nowrap text-sm font-semibold text-foreground-strong opacity-[0.07]"
          >
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Pre-exam rules for a strict sitting, shown before questions are revealed. */
export function StrictExamRules({ integrity, examTitle, children }) {
  return (
    <Card padding="lg" className="mx-auto max-w-[28rem] space-y-4">
      <span className="flex size-12 items-center justify-center rounded-[12px] bg-primary/10 text-primary">
        <ShieldCheck size={22} strokeWidth={1.5} aria-hidden="true" />
      </span>
      <div>
        <h1 className="font-heading text-xl font-extrabold text-foreground-strong">Before you start</h1>
        {examTitle && <p className="mt-1 text-sm text-muted">{examTitle} is a strict-mode exam.</p>}
      </div>
      <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground-strong">
        {strictExamRules(integrity).map((rule) => <li key={rule}>{rule}</li>)}
      </ul>
      {children}
    </Card>
  );
}
