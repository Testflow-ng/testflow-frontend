import { describe, expect, it } from 'vitest';
import { canManageOrg, pickWorkspaceOrg, roleLabel } from './workspaceOrg.js';

describe('pickWorkspaceOrg', () => {
  it('skips student and examiner memberships', () => {
    const orgs = [
      { id: '1', myRole: 'student' },
      { id: '2', myRole: 'examiner' },
      { id: '3', myRole: 'admin' },
    ];
    expect(pickWorkspaceOrg(orgs)?.id).toBe('3');
  });

  it('returns null when there is no staff membership', () => {
    expect(pickWorkspaceOrg([{ id: '1', myRole: 'student' }])).toBeNull();
    expect(pickWorkspaceOrg([])).toBeNull();
    expect(pickWorkspaceOrg(undefined)).toBeNull();
  });

  it('owner and admin can manage, others cannot', () => {
    expect(canManageOrg({ myRole: 'owner' })).toBe(true);
    expect(canManageOrg({ myRole: 'admin' })).toBe(true);
    expect(canManageOrg({ myRole: 'examiner' })).toBe(false);
    expect(canManageOrg(null)).toBe(false);
    expect(roleLabel({ myRole: 'owner' })).toBe('Owner');
    expect(roleLabel({})).toBeNull();
  });
});
