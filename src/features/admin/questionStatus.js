/*
  Review lifecycle for generated/imported questions (backend `Question.status`).
  Draft batches land as `draft` with `isActive: false`. The admin questions
  screen is the queue for them: filter, inspect, edit, then publish the ones
  that are ready. The Show toggle stays withheld from unpublished questions
  so a draft cannot reach students by flipping visibility alone; publishing
  is the step that makes a question live.
*/
export const QUESTION_STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'in_review', label: 'In review' },
  { value: 'approved', label: 'Approved' },
  { value: 'published', label: 'Published' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'archived', label: 'Archived' },
];

export const STATUS_META = {
  draft: { label: 'Draft', variant: 'warning' },
  in_review: { label: 'In review', variant: 'info' },
  approved: { label: 'Approved', variant: 'sage' },
  published: { label: 'Published', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  archived: { label: 'Archived', variant: 'outline' },
};

/** Older rows have no status and are live; only an explicit non-published status blocks Show. */
export const canShowToStudents = (question) => !question?.status || question.status === 'published';

/**
 * Publish is offered only for an explicit unpublished status. Published rows
 * and older rows with no status are already live, so there is nothing to do.
 */
export const canPublish = (question) => Boolean(question?.status) && question.status !== 'published';

/** Short batch label for the queue table; the full id stays in the title attribute. */
export function batchIdOf(question) {
  const batch = question?.sourceBatch;
  if (!batch) return null;
  const id = typeof batch === 'object' ? (batch.id ?? batch._id) : batch;
  return id ? String(id) : null;
}

export const batchLabel = (question) => {
  const id = batchIdOf(question);
  return id ? id.slice(-6) : null;
};
