import { describe, expect, it } from 'vitest';
import { FALLBACK_STATS, formatPublicStats } from './usePublicStats.js';

describe('formatPublicStats', () => {
  it('formats the live payload', () => {
    expect(
      formatPublicStats({ totalQuestions: 3407, totalStudents: 5540, totalExams: 31578, totalSubjects: 38 }),
    ).toEqual([
      ['3,407', 'Questions in the bank'],
      ['5,540', 'Students practicing'],
      ['31,578', 'Tests completed'],
      ['38', 'Courses covered'],
    ]);
  });

  it('rejects missing or zero payloads so the fallback shows', () => {
    expect(formatPublicStats(null)).toBeNull();
    expect(formatPublicStats({ totalQuestions: 0, totalStudents: 1, totalExams: 1, totalSubjects: 1 })).toBeNull();
    expect(FALLBACK_STATS[0][0]).toBe('3,400+');
  });
});
