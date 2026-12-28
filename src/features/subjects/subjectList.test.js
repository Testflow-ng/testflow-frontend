import { describe, expect, it } from 'vitest';
import { arrangeSubjects } from './subjectList.js';

const subjects = [
  { id: '1', code: 'MTH101', title: 'Maths I', level: 100, questionCount: 0 },
  { id: '2', code: 'MTH102', title: 'Maths II', level: 100, questionCount: 319 },
  { id: '3', code: 'GST112', title: 'Nigerian Peoples', level: 100, questionCount: 120 },
  { id: '4', code: 'MTH201', title: 'Maths III', level: 200, questionCount: 0 },
];

describe('arrangeSubjects', () => {
  it('hides empty courses on the default view and sorts by question count', () => {
    const { visible, hiddenEmptyCount } = arrangeSubjects(subjects);
    expect(visible.map((s) => s.code)).toEqual(['MTH102', 'GST112']);
    expect(hiddenEmptyCount).toBe(2);
  });

  it('reveals empty courses on search, level filter, pinned, or showEmpty', () => {
    expect(arrangeSubjects(subjects, { search: 'MTH201' }).visible.map((s) => s.code)).toEqual(['MTH201']);
    expect(arrangeSubjects(subjects, { filter: '200' }).visible.map((s) => s.code)).toEqual(['MTH201']);
    expect(arrangeSubjects(subjects, { filter: 'pinned', pinnedIds: ['1'] }).visible.map((s) => s.code)).toEqual(['MTH101']);
    const shown = arrangeSubjects(subjects, { showEmpty: true });
    expect(shown.visible.map((s) => s.code)).toEqual(['MTH102', 'GST112', 'MTH101', 'MTH201']);
    expect(shown.hiddenEmptyCount).toBe(0);
  });
});
