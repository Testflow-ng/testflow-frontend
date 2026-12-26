import { describe, expect, it } from 'vitest';
import { batchLabel, canShowToStudents } from './questionStatus.js';

describe('canShowToStudents', () => {
  it('allows published and legacy rows, blocks every unpublished status', () => {
    expect(canShowToStudents({ status: 'published' })).toBe(true);
    expect(canShowToStudents({})).toBe(true);
    expect(canShowToStudents(null)).toBe(true);
    for (const status of ['draft', 'in_review', 'approved', 'rejected', 'archived']) {
      expect(canShowToStudents({ status })).toBe(false);
    }
  });
});

describe('batchLabel', () => {
  it('shortens batch ids from strings and populated objects', () => {
    expect(batchLabel({ sourceBatch: '665f1a2b3c4d5e6f7a8b9c0d' })).toBe('8b9c0d');
    expect(batchLabel({ sourceBatch: { id: '665f1a2b3c4d5e6f7a8b9c0d' } })).toBe('8b9c0d');
    expect(batchLabel({})).toBeNull();
  });
});
