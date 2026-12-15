import { it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
import { parseMetricsCsv, resolveResources, rejectionCsv, exportCsv } from '../../frontend/src/services/csv.js';
import { previewMetrics } from '../../frontend/src/services/previewMetrics.js';
import { importMetrics } from '../../frontend/src/services/importMetrics.js';

const Papa = createRequire(new URL('../../frontend/package.json', import.meta.url))('papaparse');
const header = 'resource_id,date,cpu,memory\n';
const preview = body => previewMetrics(parseMetricsCsv(header + body), new Map([['x', { resourceName: 'Test' }]]));
it.each(['', ' \n\n', header, 'resource_id,cpu,memory\nx,1,2',
  'resource_id,date,cpu,cpu\nx,d,1,2', 'resource_id,date,cpu,memory,a\nx,d,1,2,3',
  header + 'x,"broken,1,2\nx,d,1,2', header + 'x,d,1,2\n'.repeat(1001)])(
  'rejects structural file errors %#', input => expect(() => parseMetricsCsv(input)).toThrow());

it('preserves BOM, quoted values, zero, leap days and physical line numbers across blank lines', () => {
  const parsed = parseMetricsCsv('\uFEFF' + header + '\r\n"x","2024-02-29","0","10"\r\n  \r\nx,2026-02-30,0,0');
  const rows = previewMetrics(parsed, new Map([['x', {}]]));
  expect(rows[0]).toMatchObject({ status: 'valid', cpu: 0, rowNumber: 3 });
  expect(rows[1]).toMatchObject({ status: 'invalid', rowNumber: 5 });
});

it.each(['x,2026-01-01,1,2,3', 'x,2026-01-01,1', 'x,2026-01-01,1,"2',
  'x,2026-01-01,1,2"3', 'x,2026-01-01,0x11,0', 'x,2026-01-01,1,', 'x,2026-01-01,1,101'])(
  'rejects malformed record %s and exports it even when no row qualifies', async line => {
    const send = vi.fn();
    const result = await importMetrics(preview(line), send);
    expect(result.invalid).toBe(1);
    expect(result.rejectedReport).toHaveLength(1);
    expect(send).not.toHaveBeenCalled();
  });

it('neutralizes formula prefixes after controls and whitespace and escapes quotes, commas and newlines', () => {
  const risky = ['=1+1', '+SUM(A1)', '-A2', '@A1', '  \t=1', '\r@X', '\u0000+X', '\u200b=2'];
  const csv = exportCsv([[...risky, '-2.5', '0', 'a,"x"\ny']]);
  expect(Papa.parse(csv).data[0]).toEqual([...risky.map(x => "'" + x), '-2.5', '0', 'a,"x"\ny']);
  const report = rejectionCsv(preview('=1+1,2026-01-01,0,0'));
  expect(Papa.parse(report).data[1][1]).toBe("'=1+1");
});

it('accounts for backend failures, duplicates, skipped rows and uncertain outcomes once', async () => {
  const rows = preview('x,2024-01-01,1,2\nx,2024-01-01,3,4\nunknown,d,1,2\nx,2024-01-02,3,4');
  const result = await importMetrics(rows, async () => ({
    status: 207, insertedCount: 1, failedCount: 1, errors: [{ index: 1, code: 121, message: 'private' }],
  }));
  expect(result).toMatchObject({ imported: 1, invalid: 1, duplicate: 1, rejected: 1, total: 4 });
  expect(result.rejectedReport.map(r => r.rowNumber)).toEqual([3, 4, 5]);
  expect(rejectionCsv(result.rejectedReport)).not.toContain('private');
});

it.each([[400, 'rejected'], [403, 'rejected'], [401, 'failed'], [429, 'failed'],
  [500, 'uncertain'], [408, 'uncertain'], [undefined, 'uncertain']])(
  'classifies HTTP or transport failure %s as %s', async (status, expected) => {
    const result = await importMetrics(preview('x,2024-01-01,1,2'), async () => {
      throw Object.assign(new Error('timeout'), { response: status ? { status, data: { message: 'private' } } : undefined });
    });
    expect(result[expected]).toBe(1);
    expect(rejectionCsv(result.rejectedReport)).not.toContain('private');
  });

it('caps batches, validates response indices and continues after uncertain writes', async () => {
  const rows = Array.from({ length: 101 }, (_, i) => ({ resourceId: 'x', status: 'valid', rowNumber: i + 2 }));
  const send = vi.fn().mockResolvedValueOnce({ status: 207, insertedCount: 99, failedCount: 1, errors: [{ index: 100 }] })
    .mockResolvedValueOnce({ status: 201, insertedCount: 1, failedCount: 0, errors: [] });
  const result = await importMetrics(rows, send);
  expect(send.mock.calls.map(call => call[1].length)).toEqual([100, 1]);
  expect(result).toMatchObject({ uncertain: 100, imported: 1 });
});

it('deduplicates lookup IDs, caps requests and surfaces lookup failure', async () => {
  const rows = Array.from({ length: 101 }, (_, i) => ({ resource_id: String(i).padStart(24, '0') }));
  const lookup = vi.fn().mockResolvedValue({ items: [] });
  await resolveResources([...rows, ...rows], lookup);
  expect(lookup.mock.calls.map(call => call[0].length)).toEqual([100, 1]);
  await expect(resolveResources(rows, async () => { throw Error('offline'); })).rejects.toThrow('offline');
});
