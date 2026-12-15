import { normalizeToUtcMidnight } from '../utils/date.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Deterministic pseudo-random generator (Mulberry32) for reproducible synthetic data.
 */
const createSeededRng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const clampPercent = (val) => Number(Math.max(0, Math.min(100, val)).toFixed(2));

const generateSeries = (days, endDate, seed, generator) => {
  const rng = createSeededRng(seed);
  const endMs = normalizeToUtcMidnight(endDate).getTime();
  const records = [];
  for (let i = 0; i < days; i += 1) {
    const date = new Date(endMs - i * MS_PER_DAY);
    const { cpu, memory } = generator(i, rng);
    records.push({
      date,
      cpuUtilizationPercent: clampPercent(cpu),
      memoryUtilizationPercent: clampPercent(memory),
    });
  }
  return records;
};

export const buildSyntheticDemoDataset = (referenceDate = new Date()) => {
  const specs = [
    // 2 IDLE
    {
      demoKey: 'demo-aws-idle-1',
      resourceName: '[Demo] legacy-staging-worker',
      cloudProvider: 'AWS',
      resourceType: 'EC2',
      instanceType: 't3.large',
      region: 'us-east-1',
      environment: 'Development',
      vcpuCount: 2,
      memoryCapacityGb: 8,
      monthlyCostUsd: 60.74,
      days: 30,
      seed: 101,
      generator: (_, rng) => ({ cpu: 1 + rng() * 2, memory: 3 + rng() * 3 }),
    },
    {
      demoKey: 'demo-azure-idle-2',
      resourceName: '[Demo] qa-unused-vm',
      cloudProvider: 'Azure',
      resourceType: 'Virtual Machine',
      instanceType: 'Standard_B2ms',
      region: 'eastus',
      environment: 'Testing',
      vcpuCount: 2,
      memoryCapacityGb: 8,
      monthlyCostUsd: 60.74,
      days: 30,
      seed: 102,
      generator: (_, rng) => ({ cpu: 0.5 + rng() * 2.5, memory: 4 + rng() * 3 }),
    },
    // 2 UNDERUTILIZED
    {
      demoKey: 'demo-aws-underutilized-1',
      resourceName: '[Demo] internal-api-dev',
      cloudProvider: 'AWS',
      resourceType: 'EC2',
      instanceType: 'm5.xlarge',
      region: 'us-east-1',
      environment: 'Development',
      vcpuCount: 4,
      memoryCapacityGb: 16,
      monthlyCostUsd: 140.16,
      days: 30,
      seed: 201,
      generator: (_, rng) => ({ cpu: 8 + rng() * 7, memory: 12 + rng() * 8 }),
    },
    {
      demoKey: 'demo-gcp-underutilized-2',
      resourceName: '[Demo] analytics-prep-node',
      cloudProvider: 'GCP',
      resourceType: 'Compute Engine',
      instanceType: 'n2-standard-4',
      region: 'us-central1',
      environment: 'Testing',
      vcpuCount: 4,
      memoryCapacityGb: 16,
      monthlyCostUsd: 141.77,
      days: 30,
      seed: 202,
      generator: (_, rng) => ({ cpu: 10 + rng() * 6, memory: 14 + rng() * 10 }),
    },
    // 2 BURSTY
    {
      demoKey: 'demo-aws-bursty-1',
      resourceName: '[Demo] batch-etl-runner',
      cloudProvider: 'AWS',
      resourceType: 'EC2',
      instanceType: 'm5.large',
      region: 'us-east-1',
      environment: 'Production',
      vcpuCount: 2,
      memoryCapacityGb: 8,
      monthlyCostUsd: 70.08,
      days: 30,
      seed: 301,
      generator: (i, rng) => ({
        cpu: i % 9 === 0 ? 85 + rng() * 7 : 12 + rng() * 8,
        memory: 28 + rng() * 12,
      }),
    },
    {
      demoKey: 'demo-azure-bursty-2',
      resourceName: '[Demo] report-export-svc',
      cloudProvider: 'Azure',
      resourceType: 'Virtual Machine',
      instanceType: 'Standard_D2s_v3',
      region: 'eastus',
      environment: 'Production',
      vcpuCount: 2,
      memoryCapacityGb: 8,
      monthlyCostUsd: 70.08,
      days: 30,
      seed: 302,
      generator: (i, rng) => ({
        cpu: 22 + rng() * 10,
        memory: i % 10 === 0 ? 87 + rng() * 6 : 32 + rng() * 12,
      }),
    },
    // 2 HEALTHY (balanced + low-CPU/high-memory)
    {
      demoKey: 'demo-gcp-healthy-1',
      resourceName: '[Demo] web-frontend-prod',
      cloudProvider: 'GCP',
      resourceType: 'Compute Engine',
      instanceType: 'e2-standard-2',
      region: 'us-central1',
      environment: 'Production',
      vcpuCount: 2,
      memoryCapacityGb: 8,
      monthlyCostUsd: 48.91,
      days: 30,
      seed: 401,
      generator: (_, rng) => ({ cpu: 42 + rng() * 15, memory: 48 + rng() * 14 }),
    },
    {
      demoKey: 'demo-aws-healthy-2',
      resourceName: '[Demo] redis-cache-prod',
      cloudProvider: 'AWS',
      resourceType: 'EC2',
      instanceType: 'r5.large',
      region: 'us-east-1',
      environment: 'Production',
      vcpuCount: 2,
      memoryCapacityGb: 16,
      monthlyCostUsd: 91.98,
      days: 30,
      seed: 402,
      generator: (_, rng) => ({ cpu: 10 + rng() * 6, memory: 64 + rng() * 10 }),
    },
    // 2 OVERLOADED (sustained CPU + sustained memory)
    {
      demoKey: 'demo-aws-overloaded-1',
      resourceName: '[Demo] ingestion-core-prod',
      cloudProvider: 'AWS',
      resourceType: 'EC2',
      instanceType: 't3.medium',
      region: 'us-east-1',
      environment: 'Production',
      vcpuCount: 2,
      memoryCapacityGb: 4,
      monthlyCostUsd: 30.37,
      days: 30,
      seed: 501,
      generator: (_, rng) => ({ cpu: 80 + rng() * 10, memory: 55 + rng() * 12 }),
    },
    {
      demoKey: 'demo-azure-overloaded-2',
      resourceName: '[Demo] search-index-prod',
      cloudProvider: 'Azure',
      resourceType: 'Virtual Machine',
      instanceType: 'Standard_D2s_v3',
      region: 'eastus',
      environment: 'Production',
      vcpuCount: 2,
      memoryCapacityGb: 8,
      monthlyCostUsd: 70.08,
      days: 30,
      seed: 502,
      generator: (_, rng) => ({ cpu: 45 + rng() * 12, memory: 83 + rng() * 8 }),
    },
    // 2 INSUFFICIENT_DATA
    {
      demoKey: 'demo-gcp-insufficient-1',
      resourceName: '[Demo] new-microservice-dev',
      cloudProvider: 'GCP',
      resourceType: 'Compute Engine',
      instanceType: 'e2-medium',
      region: 'us-central1',
      environment: 'Development',
      vcpuCount: 2,
      memoryCapacityGb: 4,
      monthlyCostUsd: 24.46,
      days: 4,
      seed: 601,
      generator: (_, rng) => ({ cpu: 5 + rng() * 5, memory: 15 + rng() * 5 }),
    },
    {
      demoKey: 'demo-azure-insufficient-2',
      resourceName: '[Demo] new-auth-proxy-test',
      cloudProvider: 'Azure',
      resourceType: 'Virtual Machine',
      instanceType: 'Standard_B2s',
      region: 'eastus',
      environment: 'Testing',
      vcpuCount: 2,
      memoryCapacityGb: 4,
      monthlyCostUsd: 30.37,
      days: 3,
      seed: 602,
      generator: (_, rng) => ({ cpu: 10 + rng() * 5, memory: 20 + rng() * 5 }),
    },
  ];

  return specs.map((spec) => ({
    resource: {
      resourceName: spec.resourceName,
      cloudProvider: spec.cloudProvider,
      resourceType: spec.resourceType,
      instanceType: spec.instanceType,
      region: spec.region,
      environment: spec.environment,
      vcpuCount: spec.vcpuCount,
      memoryCapacityGb: spec.memoryCapacityGb,
      monthlyCostUsd: spec.monthlyCostUsd,
      tags: { source: 'synthetic-demo' },
      isDemo: true,
      demoKey: spec.demoKey,
    },
    metrics: generateSeries(spec.days, referenceDate, spec.seed, spec.generator),
  }));
};
