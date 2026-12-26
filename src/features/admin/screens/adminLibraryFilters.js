export const ADMIN_LIBRARY_LIMIT = 50;

export function adminBookParams({ typeFilter, levelFilter, search, course, page }) {
  return {
    page,
    limit: ADMIN_LIBRARY_LIMIT,
    ...(typeFilter === 'textbook' || typeFilter === 'slides' ? { bookType: typeFilter } : {}),
    ...(levelFilter ? { level: Number(levelFilter) } : {}),
    ...(search.trim() ? { q: search.trim() } : {}),
    ...(course ? { subject: course } : {}),
  };
}

export function adminNoteParams({ levelFilter, search, course }) {
  return {
    page: 1,
    limit: ADMIN_LIBRARY_LIMIT,
    ...(levelFilter ? { level: Number(levelFilter) } : {}),
    ...(search.trim() ? { q: search.trim() } : {}),
    ...(course ? { subject: course } : {}),
  };
}

/** Drafts first so unpublished uploads surface for the publish toggle. */
export function sortDraftsFirst(books) {
  return [...books].sort((a, b) => Number(Boolean(a.published)) - Number(Boolean(b.published)));
}

export function mergeBooks(existing, incoming) {
  const byId = new Map(existing.map((book) => [book.id, book]));
  for (const book of incoming) byId.set(book.id, book);
  return [...byId.values()];
}
