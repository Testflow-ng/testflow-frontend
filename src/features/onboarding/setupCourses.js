export const LEVELS = ['100', '200', '300', '400', '500'];

/** Courses for a level, ones with questions first so nobody pins an empty course by mistake. */
export function coursesForLevel(subjects, level) {
  return (subjects ?? [])
    .filter((s) => String(s.level) === String(level))
    .sort((a, b) => (b.questionCount ?? 0) - (a.questionCount ?? 0) || String(a.code).localeCompare(String(b.code)));
}
