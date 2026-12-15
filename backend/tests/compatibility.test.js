import { it, expect } from 'vitest';
import { findCatalogueEntry } from '../src/config/pricingCatalogue.js';
import { findRightsizingCandidate, incompatibility } from '../src/services/rightsizing.service.js';
import { withFreshness } from '../src/services/freshness.js';

const aws = type => findCatalogueEntry('AWS', type, 'us-east-1');
const source = { ...aws('m5.xlarge'), resourceType: 'EC2' };
const series = (cpu = 19, memory = 20, peakCpu = cpu, peakMem = memory) => ({
  cpu: { p95: cpu, max: peakCpu }, memory: { p95: memory, max: peakMem },
});

it('CW04 excludes even numerically viable T3 candidates and explains the evidence gap', () => {
  const result = findRightsizingCandidate(source, series());
  expect(result.suggestedInstance.instanceType).toBe('m5.large');
  expect(result.projectedUtilization.projectedP95CpuPercent).toBe(38);
  expect(result.reason).toContain('t3.large');
  expect(result.reason).toContain('CPU credit');
  expect(findRightsizingCandidate({ ...aws('t3.large'), resourceType: 'EC2' }, series()).suggestedInstance).toBeNull();
});

it.each([
  [{ architecture: 'arm64' }, 'architecture'],
  [{ architecture: null }, 'architecture'],
  [{ region: 'different' }, 'region'],
  [{ cloudProvider: 'GCP' }, 'provider'],
  [{ instanceFamily: 'r5' }, 'family'],
  [{ compatibility: ['memory-optimized'] }, 'workload'],
  [{ cpuModel: 'shared-core' }, 'shared-core'],
])('blocks mismatched candidate metadata %#', (change, reason) => {
  expect(incompatibility(source, { ...aws('m5.large'), ...change })).toContain(reason);
});

it.each([{ resourceType: 'Bucket' }, { resourceType: 'Compute Engine' }, { instanceType: 'unknown' },
  { memoryCapacityGb: 12 }, { vcpuCount: 3 }, { monthlyCostUsd: 70.08 }])(
  'withholds unsupported source or no cheaper compatible size %#', patch => {
    expect(findRightsizingCandidate({ ...source, ...patch }, series()).suggestedInstance).toBeNull();
  });

it('keeps inclusive CPU and memory limits and rejects even small excesses before rounding', () => {
  expect(findRightsizingCandidate(source, series(35, 37.5, 45, 45)).projectedUtilization).toEqual({
    projectedP95CpuPercent: 70, projectedP95MemoryPercent: 75, projectedMaxCpuPercent: 90, projectedMaxMemoryPercent: 90,
  });
  for (const inputs of [[35.001, 30], [30, 37.501], [10, 10, 45.01, 40], [10, 10, 40, 46]]) {
    const result = findRightsizingCandidate(source, series(...inputs));
    expect(result.suggestedInstance).toBeNull();
    expect(result.reason).toContain('above');
  }
});

it('distinguishes shared-core E2 from standard E2, and Azure B from D', () => {
  const gcp = findCatalogueEntry('GCP', 'e2-standard-2', 'us-central1');
  const azure = findCatalogueEntry('Azure', 'Standard_D2s_v3', 'eastus');
  expect(findRightsizingCandidate({ ...gcp, resourceType: 'Compute Engine' }, series()).suggestedInstance).toBeNull();
  expect(findRightsizingCandidate({ ...azure, resourceType: 'Virtual Machine' }, series()).suggestedInstance).toBeNull();
  expect(findCatalogueEntry('Azure', 'Standard_B2s', 'eastus').cpuModel).toBe('credits');
  expect(findCatalogueEntry('GCP', 'e2-small', 'us-central1').cpuModel).toBe('shared-core');
});

it('does not recommend a larger instance when the entered cost exceeds catalogue rates', () => {
  const resource = { ...source, ...aws('m5.large'), monthlyCostUsd: 999 };
  expect(findRightsizingCandidate(resource, series()).suggestedInstance).toBeNull();
});

it('requires a fresh policy decision for pre-upgrade rightsizing estimates', () => {
  const row = { owner: 'x', isActive: true, classification: 'UNDERUTILIZED', inputRevision: 1,
    currentMonthlyCost: 100, estimatedMonthlySavings: 10, estimatedOptimizedMonthlyCost: 90,
    suggestedInstanceType: 'm5.large', analysisPeriod: { endDate: new Date().toISOString() } };
  const resource = { owner: 'x', inputRevision: 1, monthlyCostUsd: 100 };
  expect(withFreshness(row, resource).isStale).toBe(true);
  expect(withFreshness({ ...row, rightsizingVersion: 1 }, resource).isStale).toBe(false);
});
