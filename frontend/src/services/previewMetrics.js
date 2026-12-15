import { metricDay } from '../../../shared/metricDate.mjs';

const decimal = value => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ? Number(value) : NaN;

export function previewMetrics(data, resourceMap) {
  const seenKeys = new Set();
  return data.map((raw, idx) => {
    const rowNumber = raw.rowNumber ?? idx + 2;
    const resourceId = String(raw.resource_id ?? '').trim().toLowerCase();
    const dateRaw = String(raw.date ?? '').trim();
    const cpuRaw = String(raw.cpu ?? '').trim();
    const memRaw = String(raw.memory ?? '').trim();

    const matchedResource = resourceMap.get(resourceId);
    const normalizedDate = metricDay(dateRaw);

    const cpuNum = decimal(cpuRaw);
    const memNum = decimal(memRaw);

    let status = 'valid';
    let error = '';

    if (raw.structureError) {
      status = 'invalid';
      error = raw.structureError;
    } else if (!resourceId) {
      status = 'invalid';
      error = 'Missing resource_id.';
    } else if (!matchedResource) {
      status = 'invalid';
      error = 'Unknown or unauthorized resource_id.';
    } else if (!normalizedDate) {
      status = 'invalid';
      error = 'Invalid calendar date.';
    } else if (!Number.isFinite(cpuNum) || cpuNum < 0 || cpuNum > 100) {
      status = 'invalid';
      error = 'CPU must be a number between 0 and 100.';
    } else if (!Number.isFinite(memNum) || memNum < 0 || memNum > 100) {
      status = 'invalid';
      error = 'Memory must be a number between 0 and 100.';
    } else {
      const key = `${resourceId}::${normalizedDate}`;
      if (seenKeys.has(key)) {
        status = 'duplicate';
        error = 'Duplicate resource_id + date in CSV.';
      } else {
        seenKeys.add(key);
      }
    }

    return {
      rowNumber,
      original: [raw.resource_id, raw.date, raw.cpu, raw.memory],
      stage: 'preview',
      resourceId,
      resourceName: matchedResource?.resourceName || '--',
      date: normalizedDate || dateRaw,
      cpu: Number.isFinite(cpuNum) ? cpuNum : cpuRaw,
      memory: Number.isFinite(memNum) ? memNum : memRaw,
      status,
      error,
    };
  });
}
