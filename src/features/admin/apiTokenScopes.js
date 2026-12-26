/*
  Scopes an admin can grant an API token. Mirrors API_TOKEN_SCOPES in the
  backend (src/models/ApiToken.js): keep the two lists in step.

  Read and draft scopes can be granted by any admin for their own token. The
  original read/draft set stays ticked by default; newer read scopes must be
  ticked deliberately. Write, publish, delete, money and system scopes are
  elevated: only a super admin may grant them, and they are never ticked by
  default.
*/
export const ALL_API_TOKEN_SCOPES = [
  'subjects:read',
  'subjects:write',
  'subjects:delete',
  'library:read',
  'library:draft',
  'library:publish',
  'library:delete',
  'questions:read',
  'questions:draft',
  'questions:publish',
  'questions:delete',
  'reviews:read',
  'reviews:write',
  'reports:read',
  'audit:read',
  'users:read',
  'users:write',
  'users:delete',
  'settings:read',
  'settings:write',
  'ads:read',
  'ads:write',
  'orgs:read',
  'orgs:write',
  'billing:write',
  'notifications:read',
  'notifications:write',
  'email:read',
  'email:write',
  'tokens:read',
  'tokens:write',
  'system:write',
];

/** Write/publish/delete/money/system scopes: super admin grants only. */
export const ELEVATED_API_TOKEN_SCOPES = [
  'subjects:write',
  'subjects:delete',
  'library:publish',
  'library:delete',
  'questions:publish',
  'questions:delete',
  'reviews:write',
  'users:write',
  'users:delete',
  'settings:write',
  'ads:write',
  'orgs:write',
  'billing:write',
  'notifications:write',
  'email:write',
  'tokens:write',
  'system:write',
];

/** Read + draft scopes a normal admin may grant their own token. */
export const ADMIN_API_TOKEN_SCOPES = ALL_API_TOKEN_SCOPES.filter(
  (scope) => !ELEVATED_API_TOKEN_SCOPES.includes(scope),
);

/** Ticked by default: inspect content and land drafts, never publish. */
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

/** Scopes that can destroy data, move money, or take over access. */
export const DANGEROUS_API_TOKEN_SCOPES = [
  'subjects:delete',
  'library:delete',
  'questions:delete',
  'users:delete',
  'billing:write',
  'tokens:write',
  'system:write',
];

export const API_TOKEN_SCOPE_HINTS = {
  'subjects:read': 'Read subjects and courses.',
  'subjects:write': 'Create and edit subjects.',
  'subjects:delete': 'Delete subjects and their questions.',
  'library:read': 'Read library books and notes.',
  'library:draft': 'Create and edit library drafts, upload draft files. Cannot publish.',
  'library:publish': 'Publish library content and replace published files.',
  'library:delete': 'Delete library books and notes, including stored files.',
  'questions:read': 'Read questions.',
  'questions:draft': 'Create question drafts. Cannot publish.',
  'questions:publish': 'Publish questions so students can practise them.',
  'questions:delete': 'Delete questions.',
  'reviews:read': 'Read the review queues.',
  'reviews:write': 'Resolve items in the review queues.',
  'reports:read': 'Read reports and stats.',
  'audit:read': 'Read the admin action audit log.',
  'users:read': 'Read students, admins and rankings.',
  'users:write': 'Create and edit users, reset passwords, toggle status.',
  'users:delete': 'Delete user accounts. Super-admin role check still applies.',
  'settings:read': 'Read platform settings.',
  'settings:write': 'Change platform settings.',
  'ads:read': 'Read ads campaigns, payments and analytics.',
  'ads:write': 'Moderate ads, manage house ads and refunds.',
  'orgs:read': 'Read organisations.',
  'orgs:write': 'Suspend, reinstate and edit organisation plans.',
  'billing:write': 'Refund payments and grant or revoke entitlements.',
  'notifications:read': 'Read announcements.',
  'notifications:write': 'Broadcast announcements to students.',
  'email:read': 'Read email delivery status.',
  'email:write': 'Send test email.',
  'tokens:read': 'List API tokens.',
  'tokens:write': 'Create and revoke API tokens.',
  'system:write': 'Run system actions such as the retention sweep.',
};
