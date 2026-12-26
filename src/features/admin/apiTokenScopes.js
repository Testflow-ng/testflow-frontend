/*
  Scopes a super admin can grant an API token. Mirrors API_TOKEN_SCOPES in the
  backend (src/models/ApiToken.js): keep the two lists in step.

  Read and draft scopes are the default set: enough to inspect content and land
  drafts for human review, never to publish. Write and publish scopes are
  elevated and must be ticked deliberately.
*/
export const DEFAULT_API_TOKEN_SCOPES = [
  'subjects:read',
  'library:read',
  'library:draft',
  'questions:read',
  'questions:draft',
  'reviews:read',
  'reports:read',
  'audit:read',
];

export const PUBLISH_API_TOKEN_SCOPES = ['library:publish', 'questions:publish'];

/** Write/publish scopes: never ticked by default. */
export const ELEVATED_API_TOKEN_SCOPES = [
  'subjects:write',
  'reviews:write',
  ...PUBLISH_API_TOKEN_SCOPES,
];

export const ALL_API_TOKEN_SCOPES = [...DEFAULT_API_TOKEN_SCOPES, ...ELEVATED_API_TOKEN_SCOPES];

export const API_TOKEN_SCOPE_HINTS = {
  'subjects:read': 'Read subjects and courses.',
  'library:read': 'Read library books and notes.',
  'library:draft': 'Create and edit library drafts. Cannot publish.',
  'questions:read': 'Read questions.',
  'questions:draft': 'Create question drafts. Cannot publish.',
  'reviews:read': 'Read the review queues.',
  'reports:read': 'Read reports and stats.',
  'audit:read': 'Read the admin action audit log.',
  'subjects:write': 'Create and edit subjects.',
  'reviews:write': 'Resolve items in the review queues.',
  'library:publish': 'Publish library content so students can see it.',
  'questions:publish': 'Publish questions so students can practise them.',
};
