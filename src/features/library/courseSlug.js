/**
 * Course-code <-> URL slug conversion for public course pages.
 *
 * Canonical form is lowercase with one hyphen between the letters and the
 * number: `MTH101`, `MTH 101`, `mth-101` and `mth101` all mean `mth-101`.
 * Codes that do not split cleanly (for example `GST112A`) keep their letters
 * and digits together after the hyphen rather than guessing further.
 */

// 2-4 letters then a 2-4 digit number (MTH101, GST112, CPE201). Underscores
// are not separators, so reader ids like `bk_mth101` never parse as a course.
const CODE_PATTERN = /^([A-Z]{2,4})(\d{2,4}[A-Z]?)$/;

/** `MTH 101` -> `mth-101`. Returns '' when the value cannot be a course code. */
export function courseSlugFromCode(code) {
  const compact = String(code ?? '').trim().toUpperCase().replace(/[\s-]+/g, '');
  const match = compact.match(CODE_PATTERN);
  if (!match) return '';
  return `${match[1].toLowerCase()}-${match[2].toLowerCase()}`;
}

/**
 * Normalise anything a visitor might paste into the address bar to the
 * canonical slug, or '' when it is not a course slug at all. The reader route
 * (`/library/:id/read`) never reaches this: it has its own segment.
 */
export function normalizeCourseSlug(value) {
  let decoded = String(value ?? '').trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    return '';
  }
  return courseSlugFromCode(decoded);
}

/** `mth-101` -> `MTH101`, the stored code format used by subjects and books. */
export function courseCodeFromSlug(slug) {
  const canonical = normalizeCourseSlug(slug);
  return canonical ? canonical.replace('-', '').toUpperCase() : '';
}

/** `mth-101` -> `MTH 101`, how students write the code. */
export function displayCodeFromSlug(slug) {
  const canonical = normalizeCourseSlug(slug);
  return canonical ? canonical.replace('-', ' ').toUpperCase() : '';
}

/** Display form for a stored code, preferring a server-provided display code. */
export function displayCourseCode(course) {
  if (course?.displayCode) return String(course.displayCode);
  const slug = courseSlugFromCode(course?.code);
  return slug ? displayCodeFromSlug(slug) : String(course?.code ?? '');
}

/** Canonical public path for a course, from a code or a slug. */
export function coursePath(codeOrSlug) {
  const slug = normalizeCourseSlug(codeOrSlug) || courseSlugFromCode(codeOrSlug);
  return slug ? `/library/${slug}` : '/library';
}

/**
 * Absolute share URL for a course. `ref` records where the share started
 * (whatsapp, copy, native, library) so signups can be attributed by source
 * without storing anything personal.
 */
export function courseShareUrl(origin, codeOrSlug, ref) {
  const base = String(origin ?? '').replace(/\/$/, '');
  const path = coursePath(codeOrSlug);
  return ref ? `${base}${path}?ref=${encodeURIComponent(ref)}` : `${base}${path}`;
}

/** Plain share caption. Counts are only included when the server sent them. */
export function courseShareCaption(course, counts) {
  const code = displayCourseCode(course) || 'This course';
  const parts = [];
  if (counts?.slides) parts.push(`${counts.slides} ${counts.slides === 1 ? 'slide deck' : 'slide decks'}`);
  if (counts?.textbooks) parts.push(`${counts.textbooks} ${counts.textbooks === 1 ? 'textbook' : 'textbooks'}`);
  if (counts?.notes) parts.push(`${counts.notes} ${counts.notes === 1 ? 'note' : 'notes'}`);
  if (counts?.questions) parts.push(`${counts.questions} practice ${counts.questions === 1 ? 'question' : 'questions'}`);
  if (!parts.length) return `${code} materials and practice questions are on TestFlow.`;
  return `${code} on TestFlow: ${parts.join(', ')}.`;
}
