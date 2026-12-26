import { courseCodeFromSlug, courseSlugFromCode, displayCodeFromSlug, normalizeCourseSlug } from './courseSlug.js';

/**
 * Defensive normalisation of `GET /api/public/library/courses/:slug`.
 *
 * The backend contract is:
 *   { course, counts, materials, notes, topics, relatedCourses, sampleQuestionId? }
 * but this page is the first thing a WhatsApp visitor sees, so a missing or
 * renamed field must degrade to an honest empty state, never a crash. Every
 * list is coerced to an array, every count to a non-negative number, and
 * material access to free or paid (metadata only on the public page).
 */

const toCount = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

const toArray = (value) => (Array.isArray(value) ? value : []);

const OPEN_ACCESS = new Set(['free', 'account', 'pass', 'student-pass', 'pass-holder']);

export function normalizeAccess(value) {
  const tier = typeof value === 'object' ? value?.tier ?? value?.read : value;
  return OPEN_ACCESS.has(String(tier ?? '').trim().toLowerCase()) ? 'free' : 'paid';
}

/** Slides first, then textbooks, then everything else: slides are what students share. */
const TYPE_ORDER = { slides: 0, slide: 0, textbook: 1, book: 1, notes: 2, note: 2 };

export function materialType(material) {
  const raw = String(material?.type ?? material?.bookType ?? material?.kind ?? '').trim().toLowerCase();
  if (raw === 'slide') return 'slides';
  if (raw === 'book') return 'textbook';
  if (raw === 'note') return 'notes';
  return raw || 'material';
}

export function normalizeMaterial(material, fallbackType) {
  if (!material || typeof material !== 'object') return null;
  const title = String(material.title ?? material.name ?? '').trim();
  if (!title) return null;
  const access = material.visibility === 'paid' || Number(material.priceMinor) > 0
    ? 'paid'
    : normalizeAccess(material.access);
  return {
    id: String(material.id ?? material._id ?? title),
    title,
    type: materialType({ ...material, type: material.type ?? material.bookType ?? fallbackType }),
    pages: toCount(material.pages ?? material.pageCount ?? material.imageCount) || null,
    sizeBytes: toCount(material.sizeBytes ?? material.fileSizeBytes) || null,
    topics: toArray(material.topics).map((t) => String(t?.name ?? t ?? '').trim()).filter(Boolean),
    updatedAt: material.updatedAt ?? material.createdAt ?? null,
    access,
    // Only ever a server-minted public link; account-only materials cannot carry one.
    shareUrl: access === 'paid' ? null : (material.shareUrl ?? null),
    color: material.color ?? null,
  };
}

export function sortMaterials(materials) {
  return [...materials].sort((a, b) => {
    const byType = (TYPE_ORDER[a.type] ?? 3) - (TYPE_ORDER[b.type] ?? 3);
    if (byType) return byType;
    return String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? ''));
  });
}

export function normalizePublicCourse(raw, requestedSlug) {
  const data = raw?.data ?? raw ?? {};
  const slug = normalizeCourseSlug(requestedSlug);
  const course = data.course ?? data.subject ?? {};
  const code = String(course.code ?? courseCodeFromSlug(slug)).toUpperCase();

  const grouped = data.materials && !Array.isArray(data.materials) ? data.materials : null;
  const materials = sortMaterials(
    (grouped
      ? [
          ...toArray(grouped.slides).map((m) => normalizeMaterial(m, 'slides')),
          ...toArray(grouped.textbooks).map((m) => normalizeMaterial(m, 'textbook')),
        ]
      : toArray(data.materials ?? data.books).map((m) => normalizeMaterial(m))
    ).filter(Boolean),
  );
  const notes = sortMaterials(
    toArray(grouped?.notes ?? data.notes).map((m) => normalizeMaterial(m, 'notes')).filter(Boolean),
  );

  const counts = data.counts ?? {};
  const derived = {
    slides: materials.filter((m) => m.type === 'slides').length,
    textbooks: materials.filter((m) => m.type === 'textbook').length,
    notes: notes.length + materials.filter((m) => m.type === 'notes').length,
    questions: 0,
    topics: 0,
  };

  const topics = toArray(data.topics)
    .map((topic) => ({
      name: String(topic?.name ?? topic?.topic ?? topic ?? '').trim(),
      count: toCount(topic?.count ?? topic?.questionCount),
    }))
    .filter((topic) => topic.name);

  return {
    slug: normalizeCourseSlug(course.slug) || courseSlugFromCode(code) || slug,
    course: {
      code,
      displayCode: course.displayCode ?? displayCodeFromSlug(slug),
      title: String(course.title ?? course.name ?? '').trim(),
      level: course.level ?? null,
      semester: course.semester ?? null,
      department: course.department ?? null,
    },
    counts: {
      slides: toCount(counts.slides) || derived.slides,
      textbooks: toCount(counts.textbooks) || derived.textbooks,
      notes: toCount(counts.notes) || derived.notes,
      questions: toCount(counts.questions ?? counts.practiceQuestions),
      topics: toCount(counts.topics) || topics.length,
    },
    materials,
    notes,
    topics,
    relatedCourses: toArray(data.relatedCourses ?? data.related)
      .map((related) => {
        const relatedSlug = normalizeCourseSlug(related?.slug) || courseSlugFromCode(related?.code);
        if (!relatedSlug || relatedSlug === slug) return null;
        return {
          slug: relatedSlug,
          code: String(related.code ?? courseCodeFromSlug(relatedSlug)).toUpperCase(),
          displayCode: related.displayCode ?? displayCodeFromSlug(relatedSlug),
          title: String(related.title ?? related.name ?? '').trim(),
        };
      })
      .filter(Boolean),
    sampleQuestionId: data.sampleQuestionId ?? data.sampleQuestion?.id ?? null,
  };
}

/** True when the shelf has nothing to show yet: the page becomes demand capture. */
export function isEmptyShelf(course) {
  return (
    !course.materials.length &&
    !course.notes.length &&
    !course.counts.questions &&
    !course.topics.length
  );
}

export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = n / 1024;
  let unit = units[0];
  for (let i = 1; i < units.length && value >= 1024; i += 1) {
    value /= 1024;
    unit = units[i];
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${unit}`;
}

export function formatUpdatedAt(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}
