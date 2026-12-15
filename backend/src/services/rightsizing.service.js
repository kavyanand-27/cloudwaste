import { ANALYSIS_THRESHOLDS } from '../config/analysisThresholds.js';
import {
  findCatalogueCandidates,
  findCatalogueEntry,
} from '../config/pricingCatalogue.js';

/**
 * Simplified linear capacity projection:
 *   projected = currentUtilization * (currentCapacity / candidateCapacity)
 * Does not guarantee actual workload performance under non-linear scaling.
 */
export const projectUtilization = (currentUtil, currentCapacity, candidateCapacity) => {
  if (
    typeof currentUtil !== 'number' ||
    !Number.isFinite(currentUtil) ||
    typeof currentCapacity !== 'number' ||
    currentCapacity <= 0 ||
    typeof candidateCapacity !== 'number' ||
    candidateCapacity <= 0
  ) {
    return null;
  }
  return (currentUtil * currentCapacity) / candidateCapacity;
};

const computeTypes = {
  AWS: ['EC2', 'Compute', 'Instance'],
  Azure: ['Virtual Machine', 'VM', 'Compute', 'Instance'],
  GCP: ['Compute Engine', 'VM', 'Compute', 'Instance'],
};

export function incompatibility(source, target) {
  if (source.cloudProvider !== target.cloudProvider || source.region !== target.region) return 'provider or region mismatch';
  if (!source.architecture || source.architecture !== target.architecture) return 'unknown or incompatible CPU architecture';
  if ([source.cpuModel, target.cpuModel].includes('credits')) return 'daily data cannot establish CPU credit balance, burst duration or surplus charges';
  if (source.cpuModel !== 'standard' || target.cpuModel !== 'standard') return 'shared-core or unknown CPU performance cannot be projected from daily data';
  if (!source.instanceFamily || source.instanceFamily !== target.instanceFamily) return 'different instance family requires workload evidence';
  if (!source.compatibility.some(tag => target.compatibility.includes(tag))) return 'workload class mismatch';
  return null;
}

export function findRightsizingCandidate(resource, analysis, customThresholds = {}) {
  const none = reason => ({ suggestedInstance: null, projectedUtilization: null, reason });
  if (!resource) return none('Resource configuration is missing.');
  const { cloudProvider, region, instanceType, resourceType, monthlyCostUsd } = resource;
  const source = findCatalogueEntry(cloudProvider, instanceType, region);
  if (!source) return none('Unknown source instance for ' + cloudProvider + ' in ' + region + '.');
  if (!computeTypes[cloudProvider]?.includes(resourceType)) return none('Unsupported compute resource type.');
  if (source.vcpuCount !== resource.vcpuCount || source.memoryCapacityGb !== resource.memoryCapacityGb ||
      !Number.isFinite(monthlyCostUsd) || monthlyCostUsd < 0) return none('Check source capacity and monthly cost against the catalogue.');
  if (source.cpuModel !== 'standard') return none(incompatibility(source, source));
  const t = { ...ANALYSIS_THRESHOLDS, ...customThresholds };
  const { cpu, memory } = analysis;
  const reasons = new Map();
  const reject = (candidate, reason) => {
    if (!reasons.has(reason)) reasons.set(reason, []);
    reasons.get(reason).push(candidate.instanceType);
  };
  let best = null;
  for (const target of findCatalogueCandidates(cloudProvider, region)) {
    if (target.instanceType === instanceType) continue;
    const mismatch = incompatibility(source, target);
    if (mismatch) {
      reject(target, mismatch);
      continue;
    }
    if (!Number.isFinite(target.monthlyCostUsd) || target.monthlyCostUsd >= monthlyCostUsd) {
      reject(target, 'no lower monthly cost');
      continue;
    }
    if (target.vcpuCount > source.vcpuCount || target.memoryCapacityGb > source.memoryCapacityGb ||
        (target.vcpuCount === source.vcpuCount && target.memoryCapacityGb === source.memoryCapacityGb)) {
      reject(target, 'no capacity reduction without upsizing');
      continue;
    }
    const projections = [
      ['projectedP95CpuPercent', cpu.p95, 'vcpuCount', t.MAX_PROJECTED_P95_CPU_PERCENT],
      ['projectedP95MemoryPercent', memory.p95, 'memoryCapacityGb', t.MAX_PROJECTED_P95_MEMORY_PERCENT],
      ['projectedMaxCpuPercent', cpu.max, 'vcpuCount', t.MAX_PROJECTED_MAX_CPU_PERCENT],
      ['projectedMaxMemoryPercent', memory.max, 'memoryCapacityGb', t.MAX_PROJECTED_MAX_MEMORY_PERCENT],
    ];
    const projectedUtilization = {};
    const failures = [];
    for (const [key, value, capacity, limit] of projections) {
      const projected = projectUtilization(value, source[capacity], target[capacity]);
      if (!Number.isFinite(projected) || projected < 0 || projected > limit) {
        const metric = key.includes('Cpu') ? 'CPU' : 'memory';
        failures.push((key.includes('P95') ? 'P95 ' : 'peak ') + metric + ' missing or above ' + limit + '%');
      } else projectedUtilization[key] = Number(projected.toFixed(2));
    }
    if (failures.length) reject(target, failures.join(', '));
    else if (!best || target.monthlyCostUsd < best.suggestedInstance.monthlyCostUsd) {
      best = { suggestedInstance: target, projectedUtilization };
    }
  }
  const excluded = [...reasons].map(([why, names]) => names.join(', ') + ' excluded (' + why + ').').join(' ');
  if (!best) return none('No suitable cheaper instance. ' + excluded);
  return { ...best, reason: 'Estimated same-family capacity fit for ' + best.suggestedInstance.instanceType + '. ' + excluded };
}
