import { describe, expect, it } from 'vitest';
import { emailDomain, findDuplicateSignals, normalizeOrgName, signalsForOrganization } from './duplicates.js';

describe('organisation duplicate signals', () => {
  it('normalises case, punctuation and company suffixes in names', () => {
    expect(normalizeOrgName('  Grace CBT & Tutorials Ltd. ')).toBe('grace cbt tutorials');
  });

  it('ignores public email domains but keeps organisation domains', () => {
    expect(emailDomain('owner@gmail.com')).toBe(null);
    expect(emailDomain('admin@oauife.edu.ng')).toBe('oauife.edu.ng');
  });

  it('flags same contact email as a strong signal', () => {
    const pairs = findDuplicateSignals([
      { id: '1', name: 'Alpha CBT', slug: 'alpha', contactEmail: 'owner@alpha.test' },
      { id: '2', name: 'Beta Academy', slug: 'beta', contactEmail: 'owner@alpha.test' },
    ]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].reasons).toContain('Same contact email');
    expect(pairs[0].confidence).toBe('Strong signal');
  });

  it('flags similar names and shared non-public email domains', () => {
    const pairs = findDuplicateSignals([
      { id: 'a', name: 'Grace CBT', slug: 'grace', contactEmail: 'hello@grace.edu.ng' },
      { id: 'b', name: 'Grace CBT Lagos', slug: 'grace-lagos', contactEmail: 'admin@grace.edu.ng' },
      { id: 'c', name: 'Unrelated Physics Hub', slug: 'physics', contactEmail: 'hi@physics.test' },
    ]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].a.id).toBe('a');
    expect(pairs[0].b.id).toBe('b');
    expect(pairs[0].reasons).toContain('Same email domain (grace.edu.ng)');
    expect(pairs[0].reasons.some((reason) => reason.startsWith('Similar name'))).toBe(true);
  });

  it('does not flag organisations that merely share a generic word', () => {
    const pairs = findDuplicateSignals([
      { id: '1', name: 'Grace CBT', slug: 'grace' },
      { id: '2', name: 'Grace Academy', slug: 'grace-academy' },
    ]);
    expect(pairs).toHaveLength(0);
  });

  it('filters relationships for one organisation', () => {
    const orgs = [
      { id: '1', name: 'Alpha Centre', slug: 'alpha', contactEmail: 'a@alpha.test' },
      { id: '2', name: 'Alpha Centre Annex', slug: 'alpha-annex', contactEmail: 'a@alpha.test' },
      { id: '3', name: 'Other School', slug: 'other' },
    ];
    const related = signalsForOrganization(orgs, '2');
    expect(related).toHaveLength(1);
    expect(related[0].a.id).toBe('1');
  });
});
