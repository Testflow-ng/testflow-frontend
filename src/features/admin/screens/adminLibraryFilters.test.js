import { describe, expect, it } from 'vitest';
import { adminBookParams, adminNoteParams, mergeBooks, sortDraftsFirst } from './adminLibraryFilters.js';

describe('adminLibraryFilters', () => {
  it('builds search, course and paging params at the backend limit cap', () => {
    expect(adminBookParams({ typeFilter: 'slides', levelFilter: '200', search: ' diff2 ', course: 'MTH201', page: 2 })).toEqual({
      page: 2, limit: 50, bookType: 'slides', level: 200, q: 'diff2', subject: 'MTH201',
    });
    expect(adminNoteParams({ levelFilter: '', search: '', course: 'MTH201' })).toEqual({
      page: 1, limit: 50, subject: 'MTH201',
    });
  });

  it('sorts drafts first and merges loaded pages without duplicates', () => {
    const books = [
      { id: '1', published: true },
      { id: '2', published: false },
      { id: '3', published: false },
    ];
    expect(sortDraftsFirst(books).map((b) => b.id)).toEqual(['2', '3', '1']);
    expect(mergeBooks(books, [{ id: '2', published: true }, { id: '4', published: false }]).map((b) => [b.id, b.published]))
      .toEqual([['1', true], ['2', true], ['3', false], ['4', false]]);
  });
});
