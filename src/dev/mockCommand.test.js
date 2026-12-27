import { describe, expect, it } from 'vitest';
import { commandRoute } from './mockCommand.js';

const get = (path, params = {}) => commandRoute('GET', path, {}, { params });

describe('dev command mock', () => {
  it('answers every command endpoint with a { data } envelope', () => {
    for (const path of [
      '/api/admin/command/overview', '/api/admin/command/trends', '/api/admin/command/finance',
      '/api/admin/command/finance/transactions', '/api/admin/command/organizations',
      '/api/admin/command/organizations/org1', '/api/admin/command/domains',
      '/api/admin/command/users', '/api/admin/command/users/u1', '/api/admin/command/exams',
      '/api/admin/command/subscriptions', '/api/admin/command/activity',
      '/api/admin/command/everybody', '/api/admin/command/system',
    ]) {
      expect(get(path), path).toHaveProperty('data');
    }
  });

  it('filters transactions and organisations', () => {
    expect(get('/api/admin/command/finance/transactions', { status: 'failed' }).data.items).toHaveLength(1);
    expect(get('/api/admin/command/organizations', { plan: 'pro' }).data.items).toHaveLength(2);
    expect(get('/api/admin/command/users', { type: 'student' }).data.items.length).toBeGreaterThan(0);
    expect(get('/api/admin/command/activity', { type: 'payment' }).data.items).toHaveLength(1);
  });

  it('returns a CSV blob for the export endpoint', async () => {
    const blob = get('/api/admin/command/finance/transactions.csv', { status: 'paid' });
    expect(blob).toBeInstanceOf(Blob);
    expect(await blob.text()).toContain('TFS-884120');
  });

  it('ignores unknown paths', () => {
    expect(get('/api/admin/command/nope')).toBeUndefined();
  });
});
