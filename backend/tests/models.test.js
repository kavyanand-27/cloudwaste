import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Resource from '../src/models/Resource.js';
import UsageMetric from '../src/models/UsageMetric.js';
import Recommendation from '../src/models/Recommendation.js';

describe('Mongoose Schema Validations', () => {
  it('validates User required fields and email format', async () => {
    const validUser = new User({
      name: 'Alice Dev',
      email: 'alice@example.com',
      passwordHash: 'hashed_pw',
    });
    await expect(validUser.validate()).resolves.toBeUndefined();

    const invalidUser = new User({
      name: 'A',
      email: 'not-an-email',
    });
    await expect(invalidUser.validate()).rejects.toMatchObject({
      errors: {
        name: expect.anything(),
        email: expect.anything(),
        passwordHash: expect.anything(),
      },
    });
  });

  it('validates Resource enums and numeric bounds', async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const validResource = new Resource({
      owner: ownerId,
      resourceName: 'web-prod-01',
      cloudProvider: 'AWS',
      resourceType: 'EC2',
      instanceType: 't3.large',
      region: 'us-east-1',
      environment: 'Production',
      vcpuCount: 2,
      memoryCapacityGb: 8,
      monthlyCostUsd: 60.5,
      tags: { team: 'platform' },
    });
    await expect(validResource.validate()).resolves.toBeUndefined();

    const invalidResource = new Resource({
      owner: ownerId,
      resourceName: 'bad-vm',
      cloudProvider: 'Oracle',
      resourceType: 'VM',
      instanceType: 'small',
      region: 'us-east-1',
      environment: 'Staging',
      vcpuCount: 0,
      memoryCapacityGb: 0,
      monthlyCostUsd: -10,
    });
    await expect(invalidResource.validate()).rejects.toMatchObject({
      errors: {
        cloudProvider: expect.anything(),
        environment: expect.anything(),
        vcpuCount: expect.anything(),
        memoryCapacityGb: expect.anything(),
        monthlyCostUsd: expect.anything(),
      },
    });
  });

  it('validates UsageMetric utilization percentages between 0 and 100 and defines unique compound index', async () => {
    const resourceId = new mongoose.Types.ObjectId();
    const validMetric = new UsageMetric({
      resource: resourceId,
      date: new Date('2026-12-01'),
      cpuUtilizationPercent: 45.2,
      memoryUtilizationPercent: 62.8,
    });
    await expect(validMetric.validate()).resolves.toBeUndefined();

    const outOfRange = new UsageMetric({
      resource: resourceId,
      date: new Date('2026-12-01'),
      cpuUtilizationPercent: 105,
      memoryUtilizationPercent: -5,
    });
    await expect(outOfRange.validate()).rejects.toMatchObject({
      errors: {
        cpuUtilizationPercent: expect.anything(),
        memoryUtilizationPercent: expect.anything(),
      },
    });

    const indexes = UsageMetric.schema.indexes();
    const hasUniqueCompound = indexes.some(
      ([fields, options]) =>
        fields.resource === 1 && fields.date === 1 && options?.unique === true
    );
    expect(hasUniqueCompound).toBe(true);
  });

  it('validates Recommendation enums, bounds, and defaults', async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const resourceId = new mongoose.Types.ObjectId();
    const validRec = new Recommendation({
      owner: ownerId,
      resource: resourceId,
      classification: 'Over-provisioned',
      recommendedAction: 'Downsize instance',
      explanation: 'Average CPU below 15% over 14 days',
      heuristicConfidenceScore: 88,
      currentMonthlyCost: 120,
      estimatedOptimizedMonthlyCost: 60,
      estimatedMonthlySavings: 60,
      suggestedInstanceType: 't3.medium',
      riskLevel: 'Low',
      priorityScore: 85,
    });
    await expect(validRec.validate()).resolves.toBeUndefined();
    expect(validRec.actionStatus).toBe('Pending');

    const invalidRec = new Recommendation({
      owner: ownerId,
      resource: resourceId,
      classification: 'Idle',
      recommendedAction: 'Terminate',
      explanation: 'No activity',
      heuristicConfidenceScore: 150,
      currentMonthlyCost: 50,
      estimatedOptimizedMonthlyCost: 0,
      estimatedMonthlySavings: 50,
      riskLevel: 'Extreme',
      priorityScore: -1,
      actionStatus: 'Unknown',
    });
    await expect(invalidRec.validate()).rejects.toMatchObject({
      errors: {
        heuristicConfidenceScore: expect.anything(),
        riskLevel: expect.anything(),
        priorityScore: expect.anything(),
        actionStatus: expect.anything(),
      },
    });
  });
});
