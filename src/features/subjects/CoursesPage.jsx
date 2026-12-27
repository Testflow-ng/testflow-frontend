import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Settings2, Sparkles, Star } from 'lucide-react';
import { Button, SearchField, SegmentedControl } from '../../components/ui/index.js';
import Screen, { PageHeader } from '../../components/layout/Screen.jsx';
import { useAuth } from '../auth/useAuth.js';
import { useSubjects } from './useSubjects.js';
import SubjectGrid from './SubjectGrid.jsx';
import CourseSelectionModal from './components/CourseSelectionModal.jsx';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pinned', label: 'My courses' },
  { value: '100', label: '100L' },
  { value: '200', label: '200L' },
  { value: '300', label: '300L' },
  { value: '400', label: '400L' },
  { value: '500', label: '500L' },
];

function CoursesPage() {
  // `/courses?subject=MTH101` is where the public course page sends students
  // to practise: land on that course with its practice setup ready to open.
  const [searchParams] = useSearchParams();
  const subjectParam = (searchParams.get('subject') ?? '').toUpperCase().replace(/[\s-]+/g, '');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState(subjectParam);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const { user } = useAuth();
  const { data: subjects } = useSubjects();

  const total = subjects?.length ?? 0;
  const pinned = user?.pinnedSubjects?.length ?? 0;

  return (
    <Screen width="full" className="pb-28 sm:pb-24">
      <PageHeader
        title="Courses"
        subtitle="Choose a course and sit a timed paper. Every attempt adds to your readiness record."
        action={
          <Button data-tour="manage-courses" variant="outline" size="sm" onClick={() => setIsSelectionModalOpen(true)} leadingIcon={<Settings2 size={15} aria-hidden="true" />}>
            Manage courses
          </Button>
        }
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-[14px] border border-border bg-surface p-4">
          <span className="flex size-9 items-center justify-center rounded-[9px] bg-[var(--brand-lavender)] text-primary"><BookOpen size={17} aria-hidden="true" /></span>
          <div>
            <p className="font-heading text-xl font-extrabold leading-none tabular-nums text-foreground-strong">{total || '—'}</p>
            <p className="mt-1 text-xs text-muted">Courses in the bank</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-[14px] border border-border bg-surface p-4">
          <span className="flex size-9 items-center justify-center rounded-[9px] bg-[var(--brand-sage)] text-secondary"><Star size={17} aria-hidden="true" /></span>
          <div>
            <p className="font-heading text-xl font-extrabold leading-none tabular-nums text-foreground-strong">{pinned}</p>
            <p className="mt-1 text-xs text-muted">Pinned to your sidebar</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-[14px] border border-[var(--brand-ink)] bg-[var(--brand-ink)] p-4 text-[var(--brand-cream)]">
          <span className="flex size-9 items-center justify-center rounded-[9px] bg-[var(--brand-lime)] text-[var(--brand-ink)]"><Sparkles size={17} aria-hidden="true" /></span>
          <p className="text-xs leading-relaxed text-[rgba(246,244,238,0.78)]">Pick a paper, answer at your pace and review every correction after you submit.</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchField
          className="lg:max-w-sm lg:flex-1"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="Search course code or title"
          aria-label="Search subjects"
        />
        <div className="-mx-1 flex touch-pan-x overflow-x-auto px-1 pb-1">
          <SegmentedControl
            label="Filter courses"
            size="sm"
            value={filter}
            onValueChange={setFilter}
            options={FILTERS}
            className="shrink-0"
          />
        </div>
      </div>

      <div className="mt-5" data-tour="course-grid">
        <SubjectGrid filter={filter} search={search} autoOpenSubject={subjectParam} onOpenSelection={() => setIsSelectionModalOpen(true)} />
      </div>

      <CourseSelectionModal open={isSelectionModalOpen} onOpenChange={setIsSelectionModalOpen} />
    </Screen>
  );
}

export default CoursesPage;
