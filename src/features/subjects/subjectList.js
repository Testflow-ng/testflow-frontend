/**
 * Ordering and visibility for the course grid.
 *
 * Courses with questions come first, most questions first, so a new student
 * lands on papers they can actually start. Empty courses are hidden on the
 * default "All" view (they were a wall of dead cards), but stay reachable:
 * searching, filtering by level, viewing pinned courses, or tapping
 * "Show courses still being added" reveals them with a Notify me action.
 */
export function arrangeSubjects(subjects, { filter = 'all', search = '', pinnedIds = [], showEmpty = false } = {}) {
  const query = search.trim().toLowerCase();
  const compactQuery = query.replace(/[\s-]+/g, '');

  const matched = (subjects ?? []).filter((s) => {
    if (filter === 'pinned' && !pinnedIds.includes(s.id)) return false;
    if (filter !== 'all' && filter !== 'pinned' && String(s.level) !== filter) return false;
    if (!query) return true;
    return (
      s.code?.toLowerCase().replace(/[\s-]+/g, '').includes(compactQuery) ||
      s.title?.toLowerCase().includes(query)
    );
  });

  const sorted = [...matched].sort((a, b) => {
    const byCount = (b.questionCount ?? 0) - (a.questionCount ?? 0);
    if (byCount) return byCount;
    return String(a.code ?? '').localeCompare(String(b.code ?? ''));
  });

  const empty = sorted.filter((s) => (s.questionCount ?? 0) === 0);
  const hideEmpty = filter === 'all' && !query && !showEmpty;
  return {
    visible: hideEmpty ? sorted.filter((s) => (s.questionCount ?? 0) > 0) : sorted,
    hiddenEmptyCount: hideEmpty ? empty.length : 0,
    emptyCount: empty.length,
    matchedCount: matched.length,
  };
}
