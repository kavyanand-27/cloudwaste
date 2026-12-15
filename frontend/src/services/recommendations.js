export function isEligibleForSimulator(rec) {
  return rec?.isActive === true && rec.isStale === false &&
    ['Pending', 'Accepted'].includes(rec.actionStatus) &&
    ['IDLE', 'UNDERUTILIZED'].includes(rec.classification) &&
    Boolean(rec.resource?._id) && Number.isFinite(rec.estimatedMonthlySavings) &&
    rec.estimatedMonthlySavings > 0 && rec.estimatedMonthlySavings <= rec.resource.monthlyCostUsd;
}

export function currentRecommendations(rows) {
  const seen = new Set();
  return rows.filter(row => {
    const id = row.resource?._id;
    if (!id || seen.has(id) || row.isStale !== false || !row.isActive) return false;
    seen.add(id);
    return true;
  });
}

export async function loadCurrentRecommendations(list) {
  const get = page => list({ page, limit: 100, sortBy: 'priorityScore', order: 'desc' });
  const first = await get(1);
  const rows = [...first.items];
  for (let page = 2; page <= first.pagination.totalPages; page++) {
    const next = await get(page);
    if (next.pagination.total !== first.pagination.total) throw new Error('Recommendations changed. Refresh.');
    rows.push(...next.items);
  }
  if (new Set(rows.map(row => row._id)).size !== first.pagination.total) {
    throw new Error('Incomplete recommendation list. Refresh.');
  }
  return currentRecommendations(rows);
}

export function filterRecommendations({ recommendations, search, providerFilter, classFilter, riskFilter, effortFilter, statusFilter, sortBy, sortOrder }) {
  const q = search.trim().toLowerCase();
  return recommendations
    .filter((r) => {
      if (q && !(r.resource?.resourceName || '').toLowerCase().includes(q)) return false;
      if (providerFilter && r.resource?.cloudProvider !== providerFilter) return false;
      if (classFilter && r.classification !== classFilter) return false;
      if (riskFilter && r.riskLevel !== riskFilter) return false;
      if (effortFilter && r.implementationEffort !== effortFilter) return false;
      if (statusFilter && r.actionStatus !== statusFilter) return false;
      return true;
    })
    .sort((a, b) => {
      let valA;
      let valB;
      if (sortBy === 'estimatedMonthlySavings') {
        valA = a.estimatedMonthlySavings || 0;
        valB = b.estimatedMonthlySavings || 0;
      } else if (sortBy === 'analyzedAt') {
        valA = new Date(a.analyzedAt).getTime();
        valB = new Date(b.analyzedAt).getTime();
      } else {
        valA = a.priorityScore || 0;
        valB = b.priorityScore || 0;
      }
      return sortOrder === 'asc' ? valA - valB : valB - valA;
    });
}

export function selectEligible(previous, rows) {
  const ids = new Set(previous);
  for (const row of rows) if (isEligibleForSimulator(row)) ids.add(row._id);
  return ids;
}
