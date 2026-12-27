import { describe, expect, it } from 'vitest';
import {
  asPaged, breakdownFrom, flattenScalars, formatFieldValue, labelize, moneyOf, seriesFrom, unwrap,
} from './normalize.js';
import { cleanParams } from './api.js';

describe('unwrap', () => {
  it('unwraps { data } envelopes and leaves plain objects alone', () => {
    expect(unwrap({ data: { total: 3 } })).toEqual({ total: 3 });
    expect(unwrap({ total: 3 })).toEqual({ total: 3 });
    expect(unwrap({ data: [1, 2] })).toEqual([1, 2]);
    expect(unwrap(null)).toBeNull();
  });

  it('does not treat a row with a data field as an envelope', () => {
    const row = { id: 'x', action: 'UPDATE', data: { before: 1 } };
    expect(unwrap(row)).toEqual(row);
  });

  it('keeps pagination meta from the envelope', () => {
    expect(unwrap({ data: { items: [] }, meta: { total: 9, page: 2 } }).pagination).toEqual({ total: 9, page: 2 });
  });
});

describe('asPaged', () => {
  it('reads items/total/pages from the usual shapes', () => {
    expect(asPaged({ data: { items: [{ id: 1 }], total: 21, page: 2, pages: 3, limit: 10 } }))
      .toMatchObject({ total: 21, page: 2, pages: 3 });
    expect(asPaged({ logs: [{ id: 1 }, { id: 2 }] })).toMatchObject({ total: 2, pages: 1 });
    expect(asPaged([{ id: 1 }]).items).toHaveLength(1);
    expect(asPaged({ organizations: [{ id: 'o1' }], total: 1 }).items).toHaveLength(1);
    expect(asPaged(null)).toMatchObject({ items: [], total: 0 });
    expect(asPaged({ items: [], total: 25, limit: 10 }).pages).toBe(3);
  });
});

describe('seriesFrom', () => {
  it('reads a series array with revenue in kobo', () => {
    const series = seriesFrom({ data: { series: [{ date: '2026-12-20', signups: 5, exams: 40, revenueKobo: 50000 }] } });
    expect(series).toHaveLength(1);
    expect(series[0]).toMatchObject({ signups: 5, exams: 40, revenue: 500 });
  });

  it('merges per-metric arrays by day', () => {
    const series = seriesFrom({
      signups: [{ date: '2026-12-20', count: 5 }],
      revenue: [{ date: '2026-12-20', amountKobo: 25000 }],
      exams: [{ date: '2026-12-21', count: 9 }],
    });
    expect(series).toHaveLength(2);
    expect(series[0]).toMatchObject({ signups: 5, revenue: 250 });
    expect(series[1]).toMatchObject({ exams: 9 });
  });

  it('returns an empty series for junk', () => {
    expect(seriesFrom(null)).toEqual([]);
    expect(seriesFrom({ nope: true })).toEqual([]);
  });
});

describe('breakdownFrom', () => {
  it('reads maps and rows, dropping zeroes', () => {
    expect(breakdownFrom({ paid: 3, failed: 0 })).toEqual([{ name: 'Paid', value: 3 }]);
    expect(breakdownFrom([{ stream: 'student_pass', revenueKobo: 100 }], { valueKeys: ['revenueKobo'] }))
      .toEqual([{ name: 'Student pass', value: 100 }]);
    expect(breakdownFrom(undefined)).toEqual([]);
  });
});

describe('formatting', () => {
  it('labels and formats fields', () => {
    expect(labelize('revenueKobo')).toBe('Revenue');
    expect(labelize('past_due')).toBe('Past due');
    expect(formatFieldValue('revenueKobo', 50000)).toContain('500');
    expect(formatFieldValue('averageScore', 54)).toBe('54%');
    expect(formatFieldValue('active', true)).toBe('Yes');
    expect(moneyOf({ amountKobo: 250000 })).toContain('2,500');
    expect(moneyOf({})).toBe('-');
  });

  it('flattens nested scalars with readable labels', () => {
    const flat = flattenScalars({ users: { total: 10 }, generatedAt: '2026-12-27T00:00:00.000Z' });
    expect(flat.map((f) => f.label)).toContain('Users · Total');
  });
});

describe('cleanParams', () => {
  it('drops empty and "all" filters', () => {
    expect(cleanParams({ page: 1, q: '', status: 'all', stream: 'ads', type: undefined }))
      .toEqual({ page: 1, stream: 'ads' });
  });
});
