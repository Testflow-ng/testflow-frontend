import { describe, expect, it } from 'vitest';
import {
  courseCodeFromSlug,
  coursePath,
  courseShareCaption,
  courseShareUrl,
  courseSlugFromCode,
  displayCodeFromSlug,
  normalizeCourseSlug,
} from './courseSlug.js';
import { formatBytes, isEmptyShelf, normalizeAccess, normalizePublicCourse } from './publicCourse.js';
import { libraryGated, libraryGatedFromEnv } from './flags.js';
import { applyLibraryFilters, libraryFiltersFromParams } from './libraryFilters.js';

describe('course slug conversion', () => {
  it.each([
    ['MTH101', 'mth-101'],
    ['MTH 101', 'mth-101'],
    ['mth-101', 'mth-101'],
    ['mth101', 'mth-101'],
    [' GST 112 ', 'gst-112'],
    ['CSC201', 'csc-201'],
  ])('%s normalises to %s', (input, expected) => {
    expect(normalizeCourseSlug(input)).toBe(expected);
    expect(courseSlugFromCode(input)).toBe(expected);
  });

  it.each(['', 'library', 'bk_mth101', '101', 'mth', '../admin', 'mth/101'])(
    '%s is not a course slug',
    (input) => {
      expect(normalizeCourseSlug(input)).toBe('');
    },
  );

  it('round-trips code, slug and display forms', () => {
    expect(courseCodeFromSlug('mth-101')).toBe('MTH101');
    expect(displayCodeFromSlug('mth-101')).toBe('MTH 101');
    expect(coursePath('MTH101')).toBe('/library/mth-101');
    expect(coursePath('mth-101')).toBe('/library/mth-101');
  });

  it('builds share URLs with source tracking', () => {
    expect(courseShareUrl('https://www.testflow.com.ng', 'MTH101', 'whatsapp')).toBe(
      'https://www.testflow.com.ng/library/mth-101?ref=whatsapp',
    );
    expect(courseShareUrl('https://www.testflow.com.ng/', 'mth-101')).toBe(
      'https://www.testflow.com.ng/library/mth-101',
    );
  });

  it('only puts counts in the caption when the server sent them', () => {
    expect(courseShareCaption({ code: 'MTH101' })).toContain('MTH 101 materials');
    expect(courseShareCaption({ code: 'MTH101' }, { slides: 3, questions: 240 })).toBe(
      'MTH 101 on TestFlow: 3 slide decks, 240 practice questions.',
    );
  });
});

describe('normalizePublicCourse', () => {
  const payload = {
    course: { code: 'MTH101', displayCode: 'MTH 101', title: 'Elementary Mathematics I', level: 100, semester: 'first' },
    counts: { slides: 1, textbooks: 2, notes: 1, questions: 240, topics: 2 },
    materials: [
      { id: 'b1', title: 'Textbook', bookType: 'textbook', pages: 148, sizeBytes: 4_200_000, topics: ['Algebra'], access: 'pass' },
      { id: 's1', title: 'Slides', type: 'slides', pages: 42, access: 'free', shareUrl: 'https://www.testflow.com.ng/s/book/x' },
      { id: 'p1', title: 'Paid workbook', type: 'textbook', access: 'paid', shareUrl: 'https://leak.example/file.pdf' },
    ],
    notes: [{ id: 'n1', title: 'Week 3 notes', access: 'free' }],
    topics: [{ name: 'Limits', count: 40 }, { name: 'Algebra', count: 60 }],
    relatedCourses: [
      { code: 'MTH102', slug: 'mth-102', title: 'Elementary Mathematics II' },
      { code: 'MTH101', slug: 'mth-101', title: 'Self' },
    ],
    sampleQuestionId: 'q123',
  };

  it('orders slides before textbooks and keeps counts, topics and related courses', () => {
    const course = normalizePublicCourse(payload, 'mth-101');
    expect(course.materials.map((m) => m.id)).toEqual(['s1', 'b1', 'p1']);
    expect(course.counts).toEqual({ slides: 1, textbooks: 2, notes: 1, questions: 240, topics: 2 });
    expect(course.topics).toHaveLength(2);
    expect(course.relatedCourses.map((r) => r.slug)).toEqual(['mth-102']);
    expect(course.sampleQuestionId).toBe('q123');
    expect(isEmptyShelf(course)).toBe(false);
  });

  it('renders the backend’s grouped materials with structured access labels', () => {
    const access = { tier: 'free', read: 'free', download: 'account' };
    const course = normalizePublicCourse({
      materials: {
        slides: [{ id: 'slide', title: 'Slides', access }],
        textbooks: [{ id: 'book', title: 'Textbook', access }],
        notes: [{ id: 'note', title: 'Notes', access }],
      },
    }, 'mth-101');
    expect(course.materials.map((item) => [item.type, item.access])).toEqual([
      ['slides', 'free'], ['textbook', 'free'],
    ]);
    expect(course.notes[0]).toMatchObject({ id: 'note', type: 'notes', access: 'free' });
  });

  it('never exposes a share URL for a paid item, even if the backend sends one', () => {
    const course = normalizePublicCourse(payload, 'mth-101');
    expect(course.materials.find((m) => m.id === 'p1').shareUrl).toBeNull();
  });

  it('treats unknown access as locked', () => {
    expect(normalizeAccess('free')).toBe('free');
    expect(normalizeAccess('pass')).toBe('free');
    expect(normalizeAccess({ tier: 'free', read: 'free', download: 'account' })).toBe('free');
    expect(normalizeAccess({ tier: 'paid', locked: true })).toBe('paid');
    expect(normalizeAccess(undefined)).toBe('paid');
    expect(normalizeAccess('whatever')).toBe('paid');
  });

  it('degrades a partial payload to an honest empty shelf instead of crashing', () => {
    const course = normalizePublicCourse({}, 'gst-112');
    expect(course.course.code).toBe('GST112');
    expect(course.course.displayCode).toBe('GST 112');
    expect(course.materials).toEqual([]);
    expect(course.counts.questions).toBe(0);
    expect(isEmptyShelf(course)).toBe(true);
    expect(normalizePublicCourse(null, 'gst-112').slug).toBe('gst-112');
  });

  it('derives counts from the lists when the backend omits them', () => {
    const course = normalizePublicCourse({ materials: payload.materials, notes: payload.notes }, 'mth-101');
    expect(course.counts.slides).toBe(1);
    expect(course.counts.textbooks).toBe(2);
    expect(course.counts.notes).toBe(1);
  });
});

describe('library gate flag', () => {
  it('defaults to open and only gates on an explicit true', () => {
    expect(libraryGatedFromEnv(undefined)).toBe(false);
    expect(libraryGatedFromEnv('true')).toBe(true);
    expect(libraryGatedFromEnv('false')).toBe(false);
    expect(libraryGatedFromEnv('yes')).toBe(false);
  });

  it('admin toggle gates only on an explicit isLibraryOpen false', () => {
    expect(libraryGated(undefined, undefined)).toBe(false);
    expect(libraryGated({}, undefined)).toBe(false);
    expect(libraryGated({ isLibraryOpen: true }, undefined)).toBe(false);
    expect(libraryGated({ isLibraryOpen: false }, undefined)).toBe(true);
    expect(libraryGated({ isLibraryOpen: true }, 'true')).toBe(true);
  });
});

describe('library filter URL sync', () => {
  it('reads valid filters and rejects unknown values', () => {
    const params = new URLSearchParams('subject=mth101&type=slides&level=100&q=limits&page=2&bookmarks=1');
    expect(libraryFiltersFromParams(params)).toEqual({
      query: 'limits',
      typeFilter: 'slides',
      levelFilter: '100',
      subjectFilter: 'MTH101',
      bookmarksOnly: true,
      page: 2,
    });
    expect(libraryFiltersFromParams(new URLSearchParams('type=evil&level=999&page=-3'))).toEqual({
      query: '',
      typeFilter: 'all',
      levelFilter: '',
      subjectFilter: '',
      bookmarksOnly: false,
      page: 1,
    });
  });

  it('writes filters back, preserving unrelated params and dropping defaults', () => {
    const next = applyLibraryFilters(new URLSearchParams('preview=1&type=slides'), {
      query: '',
      typeFilter: 'all',
      levelFilter: '',
      subjectFilter: 'MTH101',
      bookmarksOnly: false,
      page: 1,
    });
    expect(next.toString()).toBe('preview=1&subject=MTH101');
  });
});

describe('formatBytes', () => {
  it('formats sizes and hides missing ones', () => {
    expect(formatBytes(1_850_000)).toBe('1.8 MB');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(null)).toBeNull();
    expect(formatBytes(0)).toBeNull();
  });
});
