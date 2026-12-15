/**
 * Illustrative demonstration cloud instance pricing catalogue.
 * NOTE: These rates are illustrative demonstration values (based on 730 hours/month),
 * NOT live, verified, or guaranteed cloud-provider pricing.
 */
export const PRICING_DISCLAIMER =
  'Illustrative demonstration pricing (730 hrs/month); not live or verified cloud-provider pricing. Excludes storage, networking, and licensing.';

const HOURS_PER_MONTH = 730;

const entry = (
  cloudProvider,
  instanceType,
  instanceFamily,
  region,
  vcpuCount,
  memoryCapacityGb,
  hourlyCostUsd,
  compatibility = ['general-purpose']
) => ({
  cloudProvider,
  instanceType,
  instanceFamily,
  region,
  vcpuCount,
  memoryCapacityGb,
  hourlyCostUsd,
  monthlyCostUsd: Number((hourlyCostUsd * HOURS_PER_MONTH).toFixed(2)),
  compatibility,
  // Current catalogued SKUs only. Unknown families fail closed.
  architecture: ['m5', 't3', 'r5', 'B-series', 'D-series', 'E-series', 'n2', 'e2']
    .includes(instanceFamily) ? 'x86_64' : null,
  cpuModel: compatibility.includes('burstable') ? 'credits'
    : ['e2-micro', 'e2-small', 'e2-medium'].includes(instanceType) ? 'shared-core' : 'standard',
});

export const PRICING_CATALOGUE = Object.freeze([
  // AWS EC2 (us-east-1)
  entry('AWS', 't3.micro', 't3', 'us-east-1', 2, 1, 0.0104, ['burstable', 'general-purpose']),
  entry('AWS', 't3.small', 't3', 'us-east-1', 2, 2, 0.0208, ['burstable', 'general-purpose']),
  entry('AWS', 't3.medium', 't3', 'us-east-1', 2, 4, 0.0416, ['burstable', 'general-purpose']),
  entry('AWS', 't3.large', 't3', 'us-east-1', 2, 8, 0.0832, ['burstable', 'general-purpose']),
  entry('AWS', 'm5.large', 'm5', 'us-east-1', 2, 8, 0.096, ['general-purpose']),
  entry('AWS', 'm5.xlarge', 'm5', 'us-east-1', 4, 16, 0.192, ['general-purpose']),
  entry('AWS', 'r5.large', 'r5', 'us-east-1', 2, 16, 0.126, ['memory-optimized']),

  // Microsoft Azure Virtual Machines (eastus)
  entry('Azure', 'Standard_B1s', 'B-series', 'eastus', 1, 1, 0.0104, ['burstable', 'general-purpose']),
  entry('Azure', 'Standard_B2s', 'B-series', 'eastus', 2, 4, 0.0416, ['burstable', 'general-purpose']),
  entry('Azure', 'Standard_B2ms', 'B-series', 'eastus', 2, 8, 0.0832, ['burstable', 'general-purpose']),
  entry('Azure', 'Standard_D2s_v3', 'D-series', 'eastus', 2, 8, 0.096, ['general-purpose']),
  entry('Azure', 'Standard_D4s_v3', 'D-series', 'eastus', 4, 16, 0.192, ['general-purpose']),
  entry('Azure', 'Standard_E2s_v3', 'E-series', 'eastus', 2, 16, 0.126, ['memory-optimized']),

  // Google Cloud Compute Engine (us-central1)
  entry('GCP', 'e2-micro', 'e2', 'us-central1', 2, 1, 0.0084, ['general-purpose']),
  entry('GCP', 'e2-small', 'e2', 'us-central1', 2, 2, 0.0168, ['general-purpose']),
  entry('GCP', 'e2-medium', 'e2', 'us-central1', 2, 4, 0.0335, ['general-purpose']),
  entry('GCP', 'e2-standard-2', 'e2', 'us-central1', 2, 8, 0.067, ['general-purpose']),
  entry('GCP', 'n2-standard-2', 'n2', 'us-central1', 2, 8, 0.0971, ['general-purpose']),
  entry('GCP', 'n2-standard-4', 'n2', 'us-central1', 4, 16, 0.1942, ['general-purpose']),
]);

export const findCatalogueCandidates = (cloudProvider, region) =>
  PRICING_CATALOGUE.filter(
    (item) => item.cloudProvider === cloudProvider && item.region === region
  );

export const findCatalogueEntry = (cloudProvider, instanceType, region) =>
  PRICING_CATALOGUE.find(
    (item) =>
      item.cloudProvider === cloudProvider &&
      item.instanceType === instanceType &&
      item.region === region
  ) || null;
