export const TYPE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'textbook', label: 'Textbooks' },
  { value: 'slides', label: 'Slides' },
  { value: 'notes', label: 'Notes' },
];

export const LEVEL_FILTERS = [
  { value: '', label: 'All levels' },
  { value: '100', label: '100 level' },
  { value: '200', label: '200 level' },
  { value: '300', label: '300 level' },
  { value: '400', label: '400 level' },
  { value: '500', label: '500 level' },
];

const TYPE_VALUES = TYPE_FILTERS.map((f) => f.value);
const LEVEL_VALUES = LEVEL_FILTERS.map((f) => f.value).filter(Boolean);

/**
 * Shelf filters live in the URL (`/library?subject=MTH101&type=slides`) so a
 * filtered shelf can be shared and survives a reload. Unknown values fall
 * back to the defaults instead of filtering to an empty shelf.
 */
export function libraryFiltersFromParams(params) {
  const type = params.get('type');
  const level = params.get('level');
  const page = Number(params.get('page'));
  return {
    query: params.get('q') ?? '',
    typeFilter: TYPE_VALUES.includes(type) ? type : 'all',
    levelFilter: LEVEL_VALUES.includes(level) ? level : '',
    subjectFilter: (params.get('subject') ?? '').toUpperCase(),
    bookmarksOnly: params.get('bookmarks') === '1',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Write filters back into a copy of the current params, preserving others (e.g. preview). */
export function applyLibraryFilters(params, filters) {
  const next = new URLSearchParams(params);
  const setOrDelete = (key, value) => (value ? next.set(key, value) : next.delete(key));
  setOrDelete('q', filters.query);
  setOrDelete('type', filters.typeFilter === 'all' ? '' : filters.typeFilter);
  setOrDelete('level', filters.levelFilter);
  setOrDelete('subject', filters.subjectFilter);
  setOrDelete('bookmarks', filters.bookmarksOnly ? '1' : '');
  setOrDelete('page', filters.page > 1 ? String(filters.page) : '');
  return next;
}
