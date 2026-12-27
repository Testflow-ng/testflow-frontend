import Logo from './Logo.jsx';
import Spinner from './ui/Spinner.jsx';

/** Full-page loading state: the TestFlow mark over the brand spinner. */
function PageLoader({ label = 'Loading' }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-20">
      <span className="flex size-14 items-center justify-center rounded-[14px] border border-[var(--brand-ink)] bg-[var(--brand-lavender)]">
        <Logo size={28} withWordmark={false} />
      </span>
      <Spinner size="lg" label={label} className="text-primary" />
    </div>
  );
}

export default PageLoader;
