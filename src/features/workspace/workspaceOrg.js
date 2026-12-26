/** Roles that may open the organisation console and manage exams. */
export const ORG_STAFF_ROLES = ['owner', 'admin'];

export const canManageOrg = (org) => Boolean(org && ORG_STAFF_ROLES.includes(org.myRole));

/**
 * Pick the workspace organisation. Student/examiner memberships must never
 * be selected: the console would load, then every management call (such as
 * creating an exam) would fail with a permission error.
 */
export const pickWorkspaceOrg = (orgs) =>
  (Array.isArray(orgs) ? orgs.find(canManageOrg) : null) ?? null;

export const roleLabel = (org) => {
  if (!org?.myRole) return null;
  return org.myRole.charAt(0).toUpperCase() + org.myRole.slice(1);
};
