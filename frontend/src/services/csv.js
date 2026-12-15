import Papa from 'papaparse';

export const columns = ['resource_id', 'date', 'cpu', 'memory'];
const field = /(?:[^",\n]*|"(?:[^"]|"")*")(?=,|$)/y;

// Papa handles quoted commas, escaped quotes and newlines. Verify the original
// syntax too, since Papa accepts bare quotes inside unquoted fields.
function validSyntax(record) {
  let start = 0;
  do {
    field.lastIndex = start;
    if (!field.test(record)) return false;
    start = field.lastIndex + 1;
  } while (start <= record.length);
  return true;
}

export function parseMetricsCsv(text) {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let cursor = 0;
  let line = 1;
  let header;
  const rows = [];
  Papa.parse(source, {
    header: false, delimiter: ',', newline: '\n',
    step({ data, errors, meta }) {
      const raw = source.slice(cursor, meta.cursor);
      const record = raw.replace(/\n$/, '');
      const rowNumber = line;
      line += raw.split('\n').length - 1;
      cursor = meta.cursor;
      if (!record.trim()) return;
      const malformed = errors.length > 0 || !validSyntax(record);
      if (malformed && record.includes('\n')) {
        throw new Error('Malformed quotes at line ' + rowNumber + '. Row boundaries are ambiguous.');
      }
      if (!header) {
        if (malformed) throw new Error('Malformed CSV header.');
        if (new Set(data).size !== data.length) throw new Error('Duplicate CSV header.');
        if (data.some(name => !columns.includes(name))) throw new Error('Unexpected CSV column.');
        if (columns.some(name => !data.includes(name))) throw new Error('Missing required CSV column.');
        header = data;
        return;
      }
      if (rows.length >= 1000) throw new Error('CSV exceeds the 1,000-row limit.');
      const structureError = malformed ? 'Malformed quoted field.' :
        data.length !== header.length ? 'Expected 4 fields, found ' + data.length + '.' : '';
      rows.push({ ...Object.fromEntries(header.map((key, i) => [key, data[i] ?? ''])), rowNumber, structureError });
    },
  });
  if (!rows.length) throw new Error('CSV contains no data rows.');
  return rows;
}

export async function resolveResources(rows, lookup) {
  const ids = [...new Set(rows.map(r => r.resource_id.trim().toLowerCase())
    .filter(id => /^[a-f\d]{24}$/.test(id)))];
  const map = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const { items } = await lookup(ids.slice(i, i + 100));
    for (const item of items) map.set(item._id, item);
  }
  return map;
}

function safeCell(value) {
  const text = String(value ?? '');
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text) && Number.isFinite(Number(text))) return text;
  return /^[\s\p{Cc}\p{Cf}]*[=+@-]/u.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text;
}

export function exportCsv(rows) {
  return Papa.unparse(rows.map(row => row.map(safeCell)), { quotes: true, newline: '\r\n' });
}

export function rejectionCsv(report) {
  return exportCsv([
    ['row_number', ...columns, 'stage', 'outcome', 'reason'],
    ...report.map(r => [r.rowNumber, ...r.original, r.stage, r.status, r.error]),
  ]);
}
