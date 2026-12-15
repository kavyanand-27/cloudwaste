import { it, expect } from 'vitest';
import { normalizeToUtcMidnight } from '../src/utils/date.js';
import { previewMetrics } from '../../frontend/src/services/previewMetrics.js';

const preview = date => previewMetrics([{ resource_id: 'r', date, cpu: '0', memory: '10' }],
  new Map([['r', { resourceName: 'test' }]]))[0];

it.each(['2026-02-30', '2026-02-29', '2026-04-31', '1900-02-29', '2026-13-01',
  '2026-02-30T00:30:00+05:30', '2026-04-20T24:00Z', '2024-02-29T05:00',
  '2024-02-29T05:00+14:30', '2024-02-29T05:00-03:60'])(
  'CW03 rejects %s at preview and persistence boundaries', date => {
    expect(preview(date)).toMatchObject({ status: 'invalid', error: 'Invalid calendar date.' });
    expect(() => normalizeToUtcMidnight(date)).toThrow();
  });

it.each([['2024-02-29', '2024-02-29'], ['2000-02-29', '2000-02-29'],
  ['2026-04-30', '2026-04-30'], ['2026-03-01T00:15:00+05:30', '2026-02-28'],
  ['2024-02-29T23:30:00.123-02:00', '2024-03-01']])(
  'CW03 accepts %s as UTC day %s', (date, day) => {
    expect(preview(date)).toMatchObject({ status: 'valid', date: day, cpu: 0 });
    expect(normalizeToUtcMidnight(date).toISOString()).toBe(day + 'T00:00:00.000Z');
  });
