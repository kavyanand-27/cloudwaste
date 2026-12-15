import { connectTestDatabase, disconnectTestDatabase } from './testDatabase.js';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import UsageMetric from '../src/models/UsageMetric.js';
import { isDuplicateKeyError } from '../src/utils/dbErrors.js';



describe('UsageMetric MongoDB Atlas Integration', () => {
  const testResourceId = new mongoose.Types.ObjectId();

  beforeAll(async () => {
    await connectTestDatabase();
  }, 15000);

  afterAll(disconnectTestDatabase, 20000);

  it('verifies compound unique index { resource: 1, date: 1 } exists in MongoDB Atlas', async () => {
    const indexes = await UsageMetric.collection.indexes();
    const compoundUnique = indexes.find(
      (idx) =>
        idx.unique === true &&
        idx.key?.resource === 1 &&
        idx.key?.date === 1
    );
    expect(compoundUnique).toBeDefined();
  });

  it('rejects duplicate daily records for the same resource even with different timestamps', async () => {
    await UsageMetric.create({
      resource: testResourceId,
      date: '2026-12-10T03:30:00.000Z',
      cpuUtilizationPercent: 25,
      memoryUtilizationPercent: 40,
    });

    let caughtError = null;
    try {
      await UsageMetric.create({
        resource: testResourceId,
        date: '2026-12-10T21:45:00.000Z',
        cpuUtilizationPercent: 30,
        memoryUtilizationPercent: 45,
      });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).not.toBeNull();
    expect(isDuplicateKeyError(caughtError)).toBe(true);
  });
});
