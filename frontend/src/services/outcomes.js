export function requestMessage(error, fallback) {
  const status = error.response?.status;
  if (status === 429) return 'Too many attempts. Wait before retrying.';
  if (status === 503) return 'Service temporarily unavailable. Please retry.';
  if (status >= 500) return fallback + ' Server error. Refresh to check the latest state.';
  if (!status) return fallback + ' Check your connection and refresh before retrying.';
  return fallback;
}

export function analysisNotice({ analyzedCount, failedCount }) {
  if (failedCount) return [analyzedCount + ' analyzed, ' + failedCount + ' failed. Refresh and retry analysis.', 'error'];
  return ['Analysis completed for ' + analyzedCount + ' resource(s).', 'success'];
}

export function sessionOutcome(stored, current, error) {
  if (!stored || stored !== current) return 'ignore';
  if (!error) return 'verified';
  return error.response?.status === 401 ? 'logout' : 'retry';
}

export function classificationShares(classes, distribution) {
  const data = classes.map(item => ({ ...item, value: Number(distribution[item.key] || 0) }));
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total) return [];
  // Allocate tenths by largest remainder. The pie itself always uses raw counts.
  for (const item of data) item.units = Math.floor(item.value * 1000 / total);
  const left = 1000 - data.reduce((sum, item) => sum + item.units, 0);
  const remainder = item => (item.value * 1000) % total;
  const ranked = [...data].sort((a,b) => remainder(b) - remainder(a));
  for (const item of ranked.slice(0, left)) item.units++;
  return data.map(item => ({ ...item, pct: (item.units / 10).toFixed(1) }));
}
