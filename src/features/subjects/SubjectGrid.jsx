import { useState } from 'react';
import { useAuth } from '../auth/useAuth.js';
import { Banner, Button, EmptyState, SkeletonCard } from '../../components/ui/index.js';
import { useStartExam } from '../exam/useStartExam.js';
import ExamStartDialog from '../exam/ExamStartDialog.jsx';
import ExamCountdown from '../exam/ExamCountdown.jsx';
import { useSubjects } from './useSubjects.js';
import SubjectCard from './SubjectCard.jsx';
import { arrangeSubjects } from './subjectList.js';

function SubjectGrid({ filter = 'all', search = '', autoOpenSubject = '', onOpenSelection }) {
  const { user } = useAuth();
  const { data: subjects, isLoading, isError, error } = useSubjects();
  const { start, isStarting, error: startError, pending, enter } = useStartExam();
  const [selected, setSelected] = useState(null);
  const [autoDismissed, setAutoDismissed] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);

  // Arriving from a public course page (`?subject=MTH101`): that course's
  // practice setup opens as soon as the subject list lands. Derived, not an
  // effect, and closing it does not reopen it.
  const autoMatch =
    autoOpenSubject && !autoDismissed
      ? subjects?.find(
          (s) => s.code?.toUpperCase().replace(/[\s-]+/g, '') === autoOpenSubject && (s.questionCount ?? 0) > 0,
        )
      : null;
  const openSubject = selected ?? autoMatch ?? null;
  const closeSubject = () => {
    setSelected(null);
    setAutoDismissed(true);
  };

  if (isLoading) {
    // Skeletons match the real card's height so the layout doesn't jump when
    // data lands.
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonCard key={i} className="h-44" />
        ))}
      </div>
    );
  }

  if (isError) {
    return <Banner variant="danger">{error?.message ?? 'Could not load subjects.'}</Banner>;
  }

  const query = search.trim().toLowerCase();
  const { visible: filteredSubjects, hiddenEmptyCount } = arrangeSubjects(subjects, {
    filter,
    search,
    pinnedIds: user?.pinnedSubjects ?? [],
    showEmpty,
  });

  if (!filteredSubjects.length && !hiddenEmptyCount) {
    if (query) {
      return (
        <EmptyState
          mood="thinking"
          title={`No subjects match "${search.trim()}"`}
          description="Try a different course code or title."
        />
      );
    }
    if (filter === 'pinned') {
      return (
        <EmptyState
          mood="encouraging"
          title="Your course list is empty"
          description="Pick the courses you are offering this semester and they appear here and in your sidebar."
          action={<Button onClick={onOpenSelection}>Add my courses</Button>}
        />
      );
    }

    return (
      <EmptyState
        mood="thinking"
        title="No subjects found"
        description="Try changing the filter or pinning some courses."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {startError ? <Banner variant="danger">{startError}</Banner> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filteredSubjects.map((subject) => (
          <SubjectCard key={subject.code} subject={subject} onSelect={setSelected} />
        ))}
      </div>

      {hiddenEmptyCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-dashed border-border bg-surface px-5 py-4">
          <p className="text-sm text-muted">
            {hiddenEmptyCount} course{hiddenEmptyCount === 1 ? ' is' : 's are'} still being added and
            {hiddenEmptyCount === 1 ? ' has' : ' have'} no questions yet.
          </p>
          <Button variant="outline" size="sm" onClick={() => setShowEmpty(true)}>
            Show them
          </Button>
        </div>
      )}
      {showEmpty && filter === 'all' && !query && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => setShowEmpty(false)}>
            Hide courses with no questions
          </Button>
        </div>
      )}

      {/* The dialog closes the moment a session exists, so the countdown is
          not layered over a sheet that is still on screen behind it. */}
      {openSubject && !pending && (
        <ExamStartDialog
          subject={openSubject}
          isStarting={isStarting}
          onClose={closeSubject}
          onConfirm={(config) => start(openSubject.code, config)}
        />
      )}

      {pending && (
        <ExamCountdown
          subjectCode={pending.subjectCode}
          questionCount={pending.questionCount ?? pending.totalQuestions}
          durationMinutes={pending.durationMinutes}
          onDone={enter}
        />
      )}
    </div>
  );
}

export default SubjectGrid;
