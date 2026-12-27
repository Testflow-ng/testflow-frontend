import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { buttonClasses } from '../components/ui/buttonClasses.js';

function NotFoundPage() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 overflow-x-clip px-4 pb-12 pt-24 text-center tf-nav-clearance">
      <span className="flex size-14 items-center justify-center rounded-[14px] border border-border bg-[var(--brand-lavender)] text-primary">
        <Compass size={26} aria-hidden="true" />
      </span>
      <p className="font-mono text-[12px] font-medium uppercase tracking-[0.2em] text-muted">Error · 404</p>
      <h1 className="font-heading text-[2.4rem] font-extrabold leading-none tracking-tight text-foreground-strong">Page not found</h1>
      <p className="max-w-[36ch] text-sm leading-relaxed text-muted">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className={buttonClasses({ size: 'lg', className: 'mt-4 px-8' })}>
        Back to home
      </Link>
    </section>
  );
}

export default NotFoundPage;
