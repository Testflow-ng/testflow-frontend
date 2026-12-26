import { describe, expect, it } from 'vitest';
import { authPathWithNext, postAuthDestination, safeNextPath } from './paths.js';

describe('safeNextPath', () => {
  it('accepts in-app paths with query strings', () => {
    expect(safeNextPath('/library/mth-101')).toBe('/library/mth-101');
    expect(safeNextPath('/courses?subject=MTH101')).toBe('/courses?subject=MTH101');
  });

  it.each([
    '//evil.example/phish',
    'https://evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    '/login',
    '/register?next=/dashboard',
    '',
    null,
    undefined,
  ])('rejects %s', (value) => {
    expect(safeNextPath(value)).toBe('/dashboard');
  });
});

describe('postAuthDestination', () => {
  it('prefers an explicit next over remembered state', () => {
    const location = {
      search: '?next=%2Fcourses%3Fsubject%3DMTH101',
      state: { from: { pathname: '/library/mth-101' } },
    };
    expect(postAuthDestination(location, '/dashboard')).toBe('/courses?subject=MTH101');
  });

  it('falls back to the page RequireAuth remembered, with its query', () => {
    const location = { search: '', state: { from: { pathname: '/library', search: '?subject=MTH101' } } };
    expect(postAuthDestination(location, '/dashboard')).toBe('/library?subject=MTH101');
  });

  it('uses the product default when nothing was preserved', () => {
    expect(postAuthDestination({ search: '', state: null }, '/dashboard')).toBe('/dashboard');
    expect(postAuthDestination({ search: '?next=//evil.example', state: null }, '/dashboard')).toBe('/dashboard');
  });
});

describe('authPathWithNext', () => {
  it('encodes the destination and omits unsafe ones', () => {
    expect(authPathWithNext('/register', '/courses?subject=MTH101')).toBe(
      '/register?next=%2Fcourses%3Fsubject%3DMTH101',
    );
    expect(authPathWithNext('/login', '//evil.example')).toBe('/login');
    expect(authPathWithNext('/login', '')).toBe('/login');
  });
});
