import { useQuery } from '@tanstack/react-query';
import { publicApi } from '../../api/public.js';

// Fallback only if /api/public/stats fails. Verified live 2026-12-28:
// 3,407 questions, 5,540 students, 31,578 exams, 38 subjects. Rounded down
// so the fallback never overclaims.
export const FALLBACK_STATS = [
  ['3,400+', 'Questions in the bank'],
  ['5,500+', 'Students practicing'],
  ['31,500+', 'Tests completed'],
  ['38', 'Courses covered'],
];

const formatCount = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n.toLocaleString('en-NG');
};

/** Map the public stats payload to ticker rows, or null if it is unusable. */
export function formatPublicStats(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const rows = [
    [formatCount(payload.totalQuestions), 'Questions in the bank'],
    [formatCount(payload.totalStudents), 'Students practicing'],
    [formatCount(payload.totalExams), 'Tests completed'],
    [formatCount(payload.totalSubjects), 'Courses covered'],
  ];
  return rows.every(([value]) => value) ? rows : null;
}

/** Live landing stats from /api/public/stats, with a truthful fallback. */
export function usePublicStats() {
  const { data } = useQuery({
    queryKey: ['landing', 'public-stats'],
    queryFn: () => publicApi.getStats().then(formatPublicStats),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return data ?? FALLBACK_STATS;
}
