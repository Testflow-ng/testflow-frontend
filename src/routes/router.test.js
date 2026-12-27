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

describe('admin operations routes', () => {
  it('routes organization directory and profiles', () => {
    expect(leafPath('/admin/organizations')).toBe('admin/organizations');
    expect(leafPath('/admin/organizations/org-1')).toBe('admin/organizations/:organizationId');
  });

  it('routes examinations and billing oversight', () => {
    expect(leafPath('/admin/examinations')).toBe('admin/examinations');
    expect(leafPath('/admin/billing')).toBe('admin/billing');
  });
});
