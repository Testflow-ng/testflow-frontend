import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  BookOpen,
  Copy,
  FileQuestion,
  LibraryBig,
  ListTree,
  Lock,
  NotebookText,
  Presentation,
  Share2,
  Target,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Skeleton,
  buttonClasses,
  useToast,
} from '../../components/ui/index.js';
import Screen from '../../components/layout/Screen.jsx';
import { ICON } from '../../components/ui/iconProps.js';
import WhatsAppIcon from '../../components/icons/WhatsAppIcon.jsx';
import { useAuth } from '../auth/useAuth.js';
import { LOGIN_PATH, REGISTER_PATH, authPathWithNext } from '../auth/paths.js';
import { shareLink } from '../../utils/share.js';
import { libraryApi } from './api.js';
import { useLibraryGated } from './flags.js';
import {
  coursePath,
  courseShareCaption,
  courseShareUrl,
  displayCodeFromSlug,
  normalizeCourseSlug,
} from './courseSlug.js';
import { formatBytes, formatUpdatedAt, isEmptyShelf, normalizePublicCourse } from './publicCourse.js';
import RequestMaterialForm from './components/RequestMaterialForm.jsx';

const SITE_URL = 'https://www.testflow.com.ng';

const ACCESS_META = {
  free: { label: 'Free to read', variant: 'success' },
  pass: { label: 'Student Pass', variant: 'lavender' },
  paid: { label: 'Locked', variant: 'warning' },
};

const TYPE_META = {
  slides: {
    label: 'Slides',
    Icon: Presentation,
    tint: 'bg-[var(--brand-lavender)] text-primary',
  },
  textbook: {
    label: 'Textbook',
    Icon: BookOpen,
    tint: 'bg-[var(--brand-sage)] text-secondary',
  },
  notes: {
    label: 'Notes',
    Icon: NotebookText,
    tint: 'bg-accent text-accent-foreground',
  },
  material: {
    label: 'Material',
    Icon: LibraryBig,
    tint: 'bg-surface-strong text-secondary',
  },
};

const cleanRef = (value) => (/^[a-z][a-z-]{0,31}$/.test(value ?? '') ? value : null);

/**
 * Public course shelf at `/library/:courseSlug`, outside RequireAuth.
 *
 * This is the page a class WhatsApp group links to: counts, slides first,
 * then textbooks and notes, honest free/pass/locked labels, a practise call
 * to action that preserves the course through signup, and request capture
 * when the shelf is empty. Crawlers never see this component; middleware.js
 * serves them the backend OG page instead.
 */
function PublicCoursePage() {
  const { courseSlug } = useParams();
  const [searchParams] = useSearchParams();
  const slug = normalizeCourseSlug(courseSlug);
  const ref = cleanRef(searchParams.get('ref'));

  // `mth101` and `MTH101` are the same shelf as `mth-101`; keep one canonical
  // URL so share and search signals do not split.
  if (slug && slug !== courseSlug) {
    return <Navigate to={`${coursePath(slug)}${ref ? `?ref=${ref}` : ''}`} replace />;
  }
  if (!slug) return <CourseNotFound slug={courseSlug} />;
  return <CourseShelf slug={slug} refSource={ref} />;
}

function CourseShelf({ slug, refSource }) {
  const libraryGated = useLibraryGated();
  const toast = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const displayCode = displayCodeFromSlug(slug);

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['public-course', slug],
    queryFn: () => libraryApi.getPublicCourse(slug, refSource),
    select: (raw) => normalizePublicCourse(raw, slug),
    staleTime: 60_000,
    retry: (count, err) => err?.status !== 404 && count < 2,
  });

  useCourseSeo(slug, data);

  const origin = typeof window !== 'undefined' ? window.location.origin : SITE_URL;
  const caption = courseShareCaption(data?.course ?? { displayCode }, data?.counts);
  const practisePath = `/courses?subject=${encodeURIComponent(data?.course.code ?? displayCode.replace(' ', ''))}`;
  const practiseHref = isAuthenticated ? practisePath : authPathWithNext(REGISTER_PATH, practisePath);
  const signInHref = authPathWithNext(LOGIN_PATH, coursePath(slug));

  const copyLink = async () => {
    const result = await shareLink(courseShareUrl(origin, slug, 'copy'), {
      title: displayCode,
      text: caption,
    });
    if (result === 'copied') toast.success('Course link copied.');
  };
  const nativeShare = async () => {
    const result = await shareLink(courseShareUrl(origin, slug, 'native'), {
      title: displayCode,
      text: caption,
    });
    if (result === 'copied') toast.success('Course link copied.');
  };

  if (isPending) return <CourseSkeleton displayCode={displayCode} />;
  if (isError && error?.status === 404) return <CourseNotFound slug={slug} />;
  if (isError) {
    return (
      <Screen width="full">
        <CourseHeader slug={slug} course={null} counts={null} />
        <Alert variant="danger" className="mt-6">
          We could not load the {displayCode} shelf. {error?.message ?? 'Check your connection and try again.'}
        </Alert>
        <Button variant="outline" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </Screen>
    );
  }

  const { course, counts, materials, notes, topics, relatedCourses, sampleQuestionId } = data;
  const empty = isEmptyShelf(data);
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${caption} ${courseShareUrl(origin, slug, 'whatsapp')}`)}`;

  return (
    <Screen width="full">
      <CourseHeader slug={slug} course={course} counts={counts} />

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <Link
          to={practiseHref}
          className={buttonClasses({
            size: 'lg',
            className: 'w-full sm:w-auto sm:min-w-56',
          })}
        >
          <Target {...ICON} />
          Practise {course.displayCode} questions
        </Link>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className={buttonClasses({
            variant: 'secondary',
            size: 'lg',
            className: 'w-full sm:w-auto',
          })}
        >
          <WhatsAppIcon size={18} />
          Share to WhatsApp
        </a>
        <div className="flex gap-2.5">
          <Button
            variant="outline"
            size="lg"
            className="flex-1 sm:flex-none"
            onClick={copyLink}
            leadingIcon={<Copy {...ICON} />}
          >
            Copy link
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="flex-1 sm:flex-none"
            onClick={nativeShare}
            leadingIcon={<Share2 {...ICON} />}
          >
            Share
          </Button>
        </div>
      </div>

      {!authLoading && !isAuthenticated ? (
        <p className="mt-3 text-sm text-muted">
          Free to join.{' '}
          <Link to={signInHref} className="font-semibold text-primary underline-offset-2 hover:underline">
            Sign in
          </Link>{' '}
          if you already have an account, and you will come straight back to {course.displayCode}.
        </p>
      ) : null}

      {libraryGated ? (
        <Alert variant="info" className="mt-5">
          The full library is still being stocked. This page shows what is ready for {course.displayCode}; anything
          missing can be requested below.
        </Alert>
      ) : null}

      <CountGrid counts={counts} />

      {topics.length ? (
        <section className="mt-10" aria-labelledby="course-topics">
          <SectionHeader id="course-topics" title="Topics" count={topics.length} />
          <ul className="mt-3.5 flex flex-wrap gap-2">
            {topics.map((topic) => (
              <li key={topic.name}>
                <Badge variant="sage" className="px-3.5 py-1.5 text-[13px]">
                  {topic.name}
                  {topic.count ? <span className="ml-1.5 tabular-nums opacity-70">{topic.count}</span> : null}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {sampleQuestionId ? (
        <Card
          padding="md"
          className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          style={{
            backgroundImage:
              'linear-gradient(120deg, var(--brand-sage) 0%, var(--brand-cream) 55%, var(--brand-lime) 130%)',
          }}
        >
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface/80 text-secondary">
              <FileQuestion {...ICON} />
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold tracking-tight text-foreground-strong">
                Try one question first
              </h2>
              <p className="mt-1 text-sm text-secondary">The answer stays hidden until you pick one.</p>
            </div>
          </div>
          <Link
            to={`/question/${encodeURIComponent(sampleQuestionId)}`}
            className={buttonClasses({ variant: 'accent' })}
          >
            <FileQuestion {...ICON} />
            Try a question
          </Link>
        </Card>
      ) : null}

      {empty ? (
        <EmptyState
          className="mt-8"
          mood="thinking"
          title={`Nothing on the ${course.displayCode} shelf yet`}
          description="No slides, notes or practice questions have been added for this course. Request what you need and it goes to the top of the upload list."
        />
      ) : (
        <>
          <MaterialSection
            id="course-slides"
            title="Slides and textbooks"
            items={materials}
            emptyTitle="No slides or textbooks yet"
            emptyDescription={`Request the ${course.displayCode} slides below and we will add them.`}
            isAuthenticated={isAuthenticated}
            slug={slug}
          />
          <MaterialSection
            id="course-notes"
            title="Class notes"
            items={notes}
            emptyTitle="No class notes yet"
            emptyDescription="Notes appear here as soon as they are published."
            isAuthenticated={isAuthenticated}
            slug={slug}
          />
        </>
      )}

      <div className="mt-8">
        <RequestMaterialForm
          slug={slug}
          displayCode={course.displayCode}
          defaultType={!counts.slides ? 'slides' : !counts.questions ? 'questions' : 'slides'}
        />
      </div>

      {relatedCourses.length ? (
        <section className="mt-12" aria-labelledby="related-courses">
          <SectionHeader id="related-courses" title="Related courses" count={relatedCourses.length} />
          <ul className="mt-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedCourses.map((related) => (
              <li key={related.slug}>
                <Link
                  to={coursePath(related.slug)}
                  className="group block h-full rounded-[20px] border border-border bg-surface p-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="inline-flex rounded-full bg-[var(--brand-lavender)] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-primary">
                      {related.displayCode}
                    </span>
                    <ArrowUpRight
                      {...ICON}
                      className="shrink-0 text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </span>
                  <span className="mt-3 block font-heading text-base font-bold leading-snug text-foreground-strong">
                    {related.title || related.displayCode}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Screen>
  );
}

function CourseHeader({ slug, course, counts }) {
  const displayCode = course?.displayCode ?? displayCodeFromSlug(slug);
  const meta = [course?.level ? `${course.level} level` : null, course?.semester, course?.department].filter(Boolean);
  return (
    <header
      className="relative overflow-hidden rounded-[28px] border border-border px-5 py-7 sm:px-8 sm:py-10"
      style={{
        backgroundImage:
          'linear-gradient(135deg, var(--brand-lavender) 0%, var(--brand-cream) 52%, var(--brand-sage) 100%)',
      }}
    >
      {/* Decorative field shapes only; the headline and chips carry the meaning. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-accent/40"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-24 hidden size-56 rounded-full border-[28px] border-surface/50 md:block"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-7 right-5 hidden select-none font-heading text-[7rem] font-extrabold leading-none tracking-tight text-primary/10 lg:block"
      >
        {displayCode}
      </span>

      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-surface/70 bg-surface/70 px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-primary backdrop-blur">
            Course library
          </span>
          {meta.length ? (
            <ul className="flex flex-wrap gap-2" aria-label="Course details">
              {meta.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center rounded-full border border-surface/70 bg-surface/60 px-3 py-1 text-xs font-semibold capitalize text-secondary backdrop-blur"
                >
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <h1 className="mt-5 font-heading text-[2.75rem] font-extrabold leading-[0.95] tracking-tight text-foreground-strong sm:text-6xl">
          {displayCode}
          {course?.title ? (
            <span className="mt-2.5 block max-w-[36rem] text-[1.55rem] leading-tight sm:text-[2.15rem]">
              <span className="tf-accent">{course.title}</span>
            </span>
          ) : null}
        </h1>
        <p className="mt-4 max-w-[40rem] text-[15px] leading-relaxed text-secondary sm:text-base">
          Slides, textbooks, class notes and CBT practice for {displayCode}, organised by topic.
          {counts?.questions ? ` ${counts.questions} practice questions are ready.` : ''}
        </p>
      </div>
    </header>
  );
}

function SectionHeader({ id, title, count }) {
  return (
    <div className="flex items-center gap-2.5">
      <h2 id={id} className="font-heading text-xl font-bold tracking-tight text-foreground-strong">
        {title}
      </h2>
      {count ? (
        <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-[var(--brand-lavender)] px-2 py-0.5 text-xs font-bold tabular-nums text-primary">
          {count}
        </span>
      ) : null}
    </div>
  );
}

function CountGrid({ counts }) {
  const stats = [
    {
      label: counts.slides === 1 ? 'Slide deck' : 'Slide decks',
      value: counts.slides,
      Icon: Presentation,
      tint: 'bg-[var(--brand-lavender)] text-primary',
    },
    {
      label: counts.textbooks === 1 ? 'Textbook' : 'Textbooks',
      value: counts.textbooks,
      Icon: BookOpen,
      tint: 'bg-[var(--brand-sage)] text-secondary',
    },
    {
      label: counts.notes === 1 ? 'Note' : 'Notes',
      value: counts.notes,
      Icon: NotebookText,
      tint: 'bg-accent text-accent-foreground',
    },
    {
      label: 'Practice questions',
      value: counts.questions,
      Icon: FileQuestion,
      tint: 'bg-[var(--brand-lavender)] text-primary',
    },
    {
      label: counts.topics === 1 ? 'Topic' : 'Topics',
      value: counts.topics,
      Icon: ListTree,
      tint: 'bg-[var(--brand-sage)] text-secondary',
    },
  ];
  return (
    <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {stats.map(({ label, value, Icon, tint }, index) => (
        <div
          key={label}
          className={`flex flex-col rounded-[20px] border border-border bg-surface p-4 transition-colors hover:border-border-strong sm:p-5 ${
            index === stats.length - 1 ? 'col-span-2 sm:col-span-1' : ''
          }`}
        >
          <span className={`order-1 flex size-9 items-center justify-center rounded-xl ${tint}`}>
            <Icon {...ICON} />
          </span>
          <dd
            className={`order-2 mt-3.5 font-heading text-[1.7rem] font-extrabold leading-none tabular-nums ${
              value ? 'text-foreground-strong' : 'text-muted'
            }`}
          >
            {value}
          </dd>
          <dt className="order-3 mt-1.5 text-[13px] leading-snug text-muted">{label}</dt>
        </div>
      ))}
    </dl>
  );
}

function MaterialSection({ id, title, items, emptyTitle, emptyDescription, isAuthenticated, slug }) {
  return (
    <section className="mt-12" aria-labelledby={id}>
      <SectionHeader id={id} title={title} count={items.length} />
      {items.length ? (
        <ul className="mt-3.5 grid gap-3 lg:grid-cols-2">
          {items.map((item) => (
            <MaterialCard key={item.id} item={item} isAuthenticated={isAuthenticated} slug={slug} />
          ))}
        </ul>
      ) : (
        <EmptyState className="mt-3 py-8" mood="thinking" title={emptyTitle} description={emptyDescription} />
      )}
    </section>
  );
}

function MaterialCard({ item, isAuthenticated, slug }) {
  const toast = useToast();
  const [sharing, setSharing] = useState(false);
  const access = ACCESS_META[item.access] ?? ACCESS_META.paid;
  const type = TYPE_META[item.type] ?? TYPE_META.material;
  const TypeIcon = type.Icon;
  const details = [
    item.pages ? `${item.pages} ${item.pages === 1 ? 'page' : 'pages'}` : null,
    formatBytes(item.sizeBytes),
    formatUpdatedAt(item.updatedAt) ? `Updated ${formatUpdatedAt(item.updatedAt)}` : null,
  ].filter(Boolean);

  const share = async () => {
    if (!item.shareUrl) return;
    setSharing(true);
    try {
      const result = await shareLink(item.shareUrl, {
        title: item.title,
        text: item.title,
      });
      if (result === 'copied') toast.success('Material link copied.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <li>
      <Card padding="md" className="flex h-full flex-col hover:border-border-strong">
        <div className="flex items-start justify-between gap-3">
          <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${type.tint}`}>
            <TypeIcon {...ICON} />
          </span>
          <Badge variant={access.variant} className="shrink-0 px-3 py-1">
            {item.access === 'paid' ? <Lock size={12} strokeWidth={1.5} aria-hidden="true" className="mr-1" /> : null}
            {access.label}
          </Badge>
        </div>
        <h3 className="mt-3.5 break-words font-heading text-base font-bold leading-snug text-foreground-strong">
          {item.title}
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          {type.label}
          {details.length ? ` · ${details.join(' · ')}` : ''}
        </p>
        {item.topics.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Topics covered">
            {item.topics.slice(0, 4).map((topic) => (
              <li key={topic}>
                <Badge variant="sage" className="px-2.5 py-1">
                  {topic}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}

        <div aria-hidden="true" className="min-h-5 flex-1" />
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {item.access === 'paid' ? (
            <Link
              to={isAuthenticated ? '/billing' : authPathWithNext(REGISTER_PATH, coursePath(slug))}
              className={buttonClasses({ variant: 'outline', size: 'sm' })}
            >
              <Lock {...ICON} />
              Unlock with Student Pass
            </Link>
          ) : item.shareUrl ? (
            <a href={item.shareUrl} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              <BookOpen {...ICON} />
              Read
            </a>
          ) : (
            <Link
              to={
                isAuthenticated
                  ? `/library?subject=${encodeURIComponent(displayCodeFromSlug(slug).replace(' ', ''))}`
                  : authPathWithNext(LOGIN_PATH, coursePath(slug))
              }
              className={buttonClasses({ variant: 'outline', size: 'sm' })}
            >
              <BookOpen {...ICON} />
              Open in library
            </Link>
          )}
          {item.shareUrl && item.access !== 'paid' ? (
            <Button variant="ghost" size="sm" onClick={share} loading={sharing} leadingIcon={<Share2 {...ICON} />}>
              Share
            </Button>
          ) : null}
        </div>
        {item.access === 'pass' ? (
          <p className="mt-2 text-xs text-muted">Reading is free with a link; downloads need the Student Pass.</p>
        ) : null}
      </Card>
    </li>
  );
}

function CourseSkeleton({ displayCode }) {
  return (
    <Screen width="full">
      <div role="status" aria-live="polite">
        <span className="sr-only">Loading the {displayCode} shelf</span>
        <div className="rounded-[28px] border border-border px-5 py-7 sm:px-8 sm:py-10" aria-hidden="true">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="mt-5 h-14 w-56 max-w-full rounded-2xl" />
          <Skeleton className="mt-3 h-8 w-80 max-w-full rounded-2xl" />
          <Skeleton className="mt-4 h-5 w-[28rem] max-w-full rounded-full" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-[20px]" />
          ))}
        </div>
        <Skeleton className="mt-8 h-44 rounded-[20px]" />
      </div>
    </Screen>
  );
}

function CourseNotFound({ slug }) {
  const displayCode = displayCodeFromSlug(slug) || 'That course';
  const validSlug = normalizeCourseSlug(slug);
  return (
    <Screen width="full">
      <EmptyState
        mood="thinking"
        title={`We could not find ${displayCode}`}
        description="The course code may be wrong, or nothing has been added for it yet. Check the code, or request the material and we will look for it."
        action={
          <Link to="/" className={buttonClasses({ variant: 'outline' })}>
            Browse TestFlow courses
          </Link>
        }
      />
      {validSlug ? (
        <div className="mx-auto mt-6 max-w-[44rem]">
          <RequestMaterialForm slug={validSlug} displayCode={displayCode} />
        </div>
      ) : null}
    </Screen>
  );
}

/**
 * Runtime meta for humans and search engines that render JavaScript. WhatsApp
 * previews come from the backend OG page via middleware, not from here.
 * `Seo.jsx` deliberately skips course paths so it cannot overwrite this.
 */
function useCourseSeo(slug, data) {
  const title = useMemo(() => {
    const code = data?.course.displayCode ?? displayCodeFromSlug(slug);
    return data?.course.title
      ? `${code} ${data.course.title}: slides, notes and practice questions | TestFlow`
      : `${code} slides, notes and practice questions | TestFlow`;
  }, [slug, data]);
  const description = useMemo(() => {
    const code = data?.course.displayCode ?? displayCodeFromSlug(slug);
    return courseShareCaption(data?.course ?? { displayCode: code }, data?.counts);
  }, [slug, data]);

  useEffect(() => {
    const canonical = `${SITE_URL}${coursePath(slug)}`;
    document.title = title;
    const setMeta = (selector, attributes) => {
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        document.head.appendChild(element);
      }
      Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    };
    setMeta('meta[name="description"]', {
      name: 'description',
      content: description,
    });
    setMeta('meta[name="robots"]', {
      name: 'robots',
      content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    });
    setMeta('meta[property="og:title"]', {
      property: 'og:title',
      content: title,
    });
    setMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: description,
    });
    setMeta('meta[property="og:url"]', {
      property: 'og:url',
      content: canonical,
    });
    setMeta('meta[property="og:locale"]', {
      property: 'og:locale',
      content: 'en_NG',
    });
    setMeta('meta[name="twitter:title"]', {
      name: 'twitter:title',
      content: title,
    });
    setMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: description,
    });
    const link = document.head.querySelector('link[rel="canonical"]');
    if (link) link.setAttribute('href', canonical);
  }, [slug, title, description]);
}

export default PublicCoursePage;
