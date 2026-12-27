import Logo from './Logo.jsx';
import Spinner from './ui/Spinner.jsx';

/** Boot splash: the TestFlow mark, wordmark and a quiet loader. */
function SplashScreen() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background tf-paper-grid">
      <span className="flex size-16 items-center justify-center rounded-[16px] border border-[var(--brand-ink)] bg-[var(--brand-ink)] shadow-[5px_5px_0_var(--brand-lime)]">
        <Logo size={32} withWordmark={false} />
      </span>

      <div className="flex flex-col items-center gap-3">
        <span className="font-heading text-xl font-extrabold tracking-[-0.03em] text-foreground-strong">
          TestFlow
        </span>
        <Spinner size="lg" label="Loading TestFlow" className="text-primary" />
      </div>
    </div>
  );
}

export default SplashScreen;
