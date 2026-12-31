import { describe, expect, it } from 'vitest';
import { matchRoutes } from 'react-router-dom';
import { routes } from './router.jsx';

const leafPath = (pathname) => {
  const matches = matchRoutes(routes, pathname);
  return matches?.[matches.length - 1]?.route.path;
};

describe('library routes', () => {
  it('sends public course pages to the public route', () => {
    expect(leafPath('/library/mth-101')).toBe('library/:courseSlug');
  });

  it('does not let the course route swallow the authenticated reader', () => {
    expect(leafPath('/library/bk_mth101/read')).toBe('library/:id/read');
  });

  it('keeps the shelf itself on the authenticated route', () => {
    expect(leafPath('/library')).toBe('library');
  });
});

describe('admin command centre routes', () => {
  it('matches every command page', () => {
    for (const path of [
      '/admin', '/admin/organizations', '/admin/finance', '/admin/subscriptions',
      '/admin/exams', '/admin/domains', '/admin/everybody', '/admin/system', '/admin/activity',
    ]) {
      expect(leafPath(path), path).toBe(path.slice(1));
    }
  });

  it('keeps detail routes distinct from list routes', () => {
    expect(leafPath('/admin/organizations/org1')).toBe('admin/organizations/:id');
    expect(leafPath('/admin/users')).toBe('admin/users');
    expect(leafPath('/admin/users/u1')).toBe('admin/users/:id');
  });
});

describe('batch 2 routes', () => {
  it('matches onboarding setup', () => {
    expect(leafPath('/setup')).toBe('setup');
  });

  it('sends every Testflow for Everyone link to Studio', () => {
    expect(leafPath('/everybody')).toBe('everybody');
    expect(leafPath('/everybody/signin')).toBe('everybody/*');
    expect(leafPath('/workspace/students')).toBe('workspace/*');
    expect(leafPath('/oauth/authorize')).toBe('oauth/authorize');
  });

  it('still matches lazy admin screens', () => {
    expect(leafPath('/admin/questions')).toBe('admin/questions');
    expect(leafPath('/billing')).toBe('billing');
  });
});
