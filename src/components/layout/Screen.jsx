import { cn } from '../../utils/cn.js';
import Breadcrumb from '../ui/Breadcrumb.jsx';
import BackButton from '../ui/BackButton.jsx';

const widths = {
  sm: 'max-w-[32rem]',
  md: 'max-w-[40rem]',
  lg: 'max-w-[44rem]',
  xl: 'max-w-[56rem]',
  full: 'max-w-[72rem]',
};

/**
 * The single page shell for every in-app screen.
 *
 * Replaces the `mx-auto w-full max-w-* px-5 pb-28 pt-6 lg:pb-8` string that was
 * copy-pasted across ~15 pages. Beyond de-duplication it fixes two things that
 * string got wrong on phones:
 *
 * - Bottom padding is now derived from the real nav height *plus* the home
 *   indicator inset (`.tf-nav-clearance`), instead of a hard-coded 7rem that
 *   left content tucked under the bar on notched iPhones.
 * - Horizontal padding comes from `--screen-gutter` (`.tf-gutter`), so gutters
 *   stay identical across screens and clear landscape notches.
 */
function Screen({
  as: Component = 'section',
  width = 'lg',
  className,
  children,
  ...props
}) {
  return (
    <Component
      className={cn(
        'mx-auto w-full min-w-0 max-w-full flex-1 pt-6 tf-gutter tf-nav-clearance sm:pt-8',
        widths[width] ?? widths.lg,
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

/**
 * Standard screen title block. Every page previously rolled its own heading
 * with a different size and weight (`text-2xl font-extrabold` on one screen,
 * `text-xl font-black` on the next); one component keeps the type hierarchy
 * identical everywhere.
 */
function ScreenHeader({ title, subtitle, action, eyebrow, breadcrumbs, back, className }) {
  return (
    <header className={cn('flex flex-col gap-3 border-b border-border pb-5', className)}>
      {back ? <BackButton to={back === true ? undefined : back} className="-mb-1 self-start" /> : null}
      {breadcrumbs ? <Breadcrumb items={breadcrumbs} /> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? <p className="tf-kicker mb-1.5 text-primary">{eyebrow}</p> : null}
          <h1 className="font-heading text-[1.9rem] font-extrabold leading-[1.04] tracking-tight text-foreground-strong sm:text-[2.15rem]">
            {title}
          </h1>
          {subtitle ? <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-muted sm:text-[15px]">{subtitle}</p> : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:pb-0.5">{action}</div> : null}
      </div>
    </header>
  );
}

/** Same component under its design-system name: title, subtitle, actions, optional back link or breadcrumbs. */
const PageHeader = ScreenHeader;

export { Screen, ScreenHeader, PageHeader };
export default Screen;
