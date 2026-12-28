import { describe, expect, it } from 'vitest';
import { batchLabel, canPublish, canShowToStudents } from './questionStatus.js';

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

describe('canPublish', () => {
  it('allows every explicit unpublished status', () => {
    for (const status of ['draft', 'in_review', 'approved', 'rejected', 'archived']) {
      expect(canPublish({ status })).toBe(true);
    }
  });

  it('does not offer publish for published or legacy rows, which are already live', () => {
    expect(canPublish({ status: 'published' })).toBe(false);
    expect(canPublish({})).toBe(false);
    expect(canPublish({ status: null })).toBe(false);
    expect(canPublish(null)).toBe(false);
    expect(canPublish(undefined)).toBe(false);
  });
});

describe('batchLabel', () => {
  it('shortens batch ids from strings and populated objects', () => {
    expect(batchLabel({ sourceBatch: '665f1a2b3c4d5e6f7a8b9c0d' })).toBe('8b9c0d');
    expect(batchLabel({ sourceBatch: { id: '665f1a2b3c4d5e6f7a8b9c0d' } })).toBe('8b9c0d');
    expect(batchLabel({})).toBeNull();
  });
});
