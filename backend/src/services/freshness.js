export const RIGHTSIZING_VERSION = 1;

// Legacy rows have no revision or window and must be analyzed once.
export function withFreshness(rec, resource = rec.resource) {
  const row = rec.toObject ? rec.toObject() : rec;
  const cost = resource?.monthlyCostUsd;
  const savings = row.estimatedMonthlySavings;
  const optimized = row.estimatedOptimizedMonthlyCost;
  const outdatedPolicy = row.classification === 'UNDERUTILIZED' && row.rightsizingVersion !== RIGHTSIZING_VERSION;
  const invalid = outdatedPolicy || !resource || String(resource.owner) !== String(row.owner) ||
    !Number.isSafeInteger(resource.inputRevision) || row.inputRevision !== resource.inputRevision ||
    typeof row.analysisPeriod?.endDate !== 'string' ||
    row.analysisPeriod.endDate.slice(0, 10) !== new Date().toISOString().slice(0, 10) ||
    !Number.isFinite(cost) || cost < 0 || row.currentMonthlyCost !== Number(cost.toFixed(2)) ||
    !Number.isFinite(savings) || savings < 0 || savings > row.currentMonthlyCost ||
    !Number.isFinite(optimized) || optimized < 0 ||
    Math.abs(row.currentMonthlyCost - optimized - savings) > 0.005 ||
    (savings > 0 && row.classification !== 'IDLE' &&
      !(row.classification === 'UNDERUTILIZED' && row.suggestedInstanceType));
  return { ...row, isStale: !row.isActive || invalid };
}

export function dashboardRows(resources, recommendations) {
  const byId = new Map(resources.map(r => [String(r._id), r]));
  const seen = new Set();
  const current = [];
  let staleResources = 0;
  // Query supplies most recent first. Never fall back to an older decision.
  for (const rec of recommendations) {
    const id = String(rec.resource);
    const resource = byId.get(id);
    if (!resource || seen.has(id) || !rec.isActive) continue;
    seen.add(id);
    const row = withFreshness(rec, resource);
    if (row.isStale) staleResources++;
    else current.push({ ...row, resource });
  }
  return { current, staleResources };
}
