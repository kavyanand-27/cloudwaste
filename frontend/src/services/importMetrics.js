function batchResults(batch, result) {
  const { status, insertedCount, failedCount, errors } = result ?? {};
  const indexed = new Map();
  if (Array.isArray(errors)) {
    for (const error of errors) {
      if (!Number.isInteger(error?.index) || error.index < 0 || error.index >= batch.length ||
          indexed.has(error.index)) return null;
      indexed.set(error.index, error);
    }
  }
  if (!Array.isArray(errors) || failedCount !== indexed.size ||
      insertedCount !== batch.length - failedCount ||
      status !== (failedCount === 0 ? 201 : insertedCount === 0 ? 409 : 207)) return null;
  return batch.map((row, i) => {
    const failure = indexed.get(i);
    if (!failure) return { ...row, stage: 'database', status: 'imported' };
    const duplicate = failure.code === 11000;
    return { ...row, stage: 'database', status: duplicate ? 'duplicate' : 'rejected',
      error: duplicate ? 'Daily record already exists.' : 'Database rejected record.' };
  });
}

async function submit(batch, send) {
  const payload = batch.map(r => ({
    date: r.date, cpuUtilizationPercent: r.cpu, memoryUtilizationPercent: r.memory,
  }));
  let result;
  try {
    result = await send(batch[0].resourceId, payload);
  } catch (err) {
    const status = err.response?.status;
    if (status === 409) result = { ...err.response.data, status };
    else if (status >= 400 && status < 500 && status !== 408) {
      const rejected = [400, 403, 404, 413, 422].includes(status);
      return batch.map(row => ({ ...row, stage: 'request', status: rejected ? 'rejected' : 'failed',
        error: (rejected ? 'Batch rejected' : 'Request failed') + ' (HTTP ' + status + ').' }));
    }
  }
  return batchResults(batch, result) ?? batch.map(row => ({
    ...row, stage: 'confirmation', status: 'uncertain',
    error: 'Write not confirmed. Check stored metrics before retrying.',
  }));
}

export function summarize(outcomes) {
  const counts = { imported: 0, invalid: 0, duplicate: 0, rejected: 0, failed: 0, uncertain: 0 };
  const affected = new Set();
  for (const row of outcomes) {
    counts[row.status]++;
    if (row.status === 'imported') affected.add(row.resourceId);
  }
  const rejectedReport = outcomes.filter(r => r.status !== 'imported')
    .sort((a, b) => a.rowNumber - b.rowNumber);
  return { ...counts, total: outcomes.length, rejectedReport, affectedResourceIds: [...affected] };
}

export async function importMetrics(rows, send) {
  const outcomes = [];
  const groups = new Map();
  for (const row of rows) {
    if (row.status !== 'valid') outcomes.push(row);
    else {
      if (!groups.has(row.resourceId)) groups.set(row.resourceId, []);
      groups.get(row.resourceId).push(row);
    }
  }
  for (const group of groups.values()) {
    for (let i = 0; i < group.length; i += 100) {
      outcomes.push(...await submit(group.slice(i, i + 100), send));
    }
  }
  return summarize(outcomes);
}
