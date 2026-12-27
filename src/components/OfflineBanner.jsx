import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

/**
 * Offline notice. A slim editorial status strip: no mascot, no takeover.
 * Going offline is information, not an emergency.
 */
function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div
      role="status"
      className="tf-rise-in flex items-center justify-center gap-2 border-b border-[var(--brand-ink)] bg-[var(--brand-ink)] px-4 py-2 text-center text-[var(--brand-cream)]"
    >
      <span className="flex size-5 items-center justify-center rounded-[6px] bg-[var(--brand-lime)] text-[var(--brand-ink)]">
        <WifiOff size={12} aria-hidden="true" />
      </span>
      <span className="tf-kicker text-[10px] text-[var(--brand-cream)]">
        Offline — reconnect before changing answers
      </span>
    </div>
  );
}

export default OfflineBanner;
