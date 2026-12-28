import { describe, expect, it } from 'vitest';
import { coursesForLevel } from './setupCourses.js';

describe('coursesForLevel', () => {
  const subjects = [
    { id: '1', code: 'MTH101', level: 100, questionCount: 0 },
    { id: '2', code: 'GST101', level: '100', questionCount: 50 },
    { id: '3', code: 'MTH201', level: 200, questionCount: 99 },
    { id: '4', code: 'BIO101', level: 100, questionCount: 10 },
  ];

  it('keeps only the chosen level, string or number', () => {
    expect(coursesForLevel(subjects, '100').map((s) => s.code)).toEqual(['GST101', 'BIO101', 'MTH101']);
  });

  it('puts courses with questions first', () => {
    expect(coursesForLevel(subjects, 100)[0].questionCount).toBe(50);
  });

  it('handles missing data', () => {
    expect(coursesForLevel(undefined, '100')).toEqual([]);
    expect(coursesForLevel(subjects, '')).toEqual([]);
  });
});
