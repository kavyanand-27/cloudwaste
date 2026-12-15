import { connectTestDatabase, disconnectTestDatabase } from './testDatabase.js';
import { reconcileRecommendations } from '../src/services/reconcileRecommendations.js';
import { beforeAll, afterAll, it, expect, vi } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Resource from '../src/models/Resource.js';
import Recommendation from '../src/models/Recommendation.js';
import UsageMetric from '../src/models/UsageMetric.js';
import { buildSyntheticDemoDataset } from '../src/data/demoDataset.js';
import { dashboardRows } from '../src/services/freshness.js';
import { analyzeSingleResource } from '../src/services/analysisOrchestration.service.js';
import { currentRecommendations, isEligibleForSimulator } from '../../frontend/src/services/recommendations.js';

beforeAll(connectTestDatabase, 30000);
afterAll(disconnectTestDatabase, 20000);

async function account() {
  const { body } = await request(app).post('/api/auth/register').send({
    name: 'Regression', email: crypto.randomUUID() + '@example.com', password: crypto.randomUUID() + 'Ab1',
  }).expect(201);
  const api = (method, route) => request(app)[method]('/api/' + route)
    .set('Authorization', 'Bearer ' + body.token);
  const summary = async () => (await api('get', 'dashboard/summary').expect(200)).body;
  return { owner: body.user.id, api, summary };
}

const metric = date => ({ date, cpuUtilizationPercent: 0, memoryUtilizationPercent: 0 });
async function fixture(seed = true) {
  const { api, summary, owner } = await account();
  const [item] = buildSyntheticDemoDataset();
  const { id } = await Resource.create({ ...item.resource, owner });
  const path = 'resources/' + id;
  const metrics = path + '/metrics';
  const bulk = rows => api('post', metrics + '/bulk').send({ metrics: rows });
  if (seed) await bulk(item.metrics).expect(201);
  const run = async (windowDays = 30) =>
    (await api('post', 'analysis/' + path).send({ windowDays }).expect(200)).body.recommendation;
  const latest = async () => (await api('get', 'analysis/' + path).expect(200)).body;
  const list = async () => (await api('get', 'recommendations').expect(200)).body.items;
  const update = patch => api('put', path).send(patch).expect(200);
  const stale = async () => {
    expect((await latest()).isStale).toBe(true);
    const rows = await list();
    expect(rows[0].isStale).toBe(true);
    expect(isEligibleForSimulator(rows[0])).toBe(false);
    expect(currentRecommendations(rows)).toHaveLength(0);
    expect(await summary()).toMatchObject({ staleResources: 1, analyzedResources: 0,
      topOptimizationOpportunities: [], spending: { potentialMonthlySavings: 0, potentialAnnualSavings: 0 } });
  };
  return { api, id, owner, metrics, run, latest, list, update, summary, bulk, stale };
}

it('CW01 archives only surplus active rows and reconciles idempotently', async () => {
  const history = mongoose.connection.db.collection('migration_fixture');
  const owner = new mongoose.Types.ObjectId(), resource = new mongoose.Types.ObjectId();
  const key = { owner, resource };
  await history.insertMany([
    { ...key, isActive: false, actionStatus: 'Implemented' },
    { ...key, isActive: true, analyzedAt: new Date(1), actionStatus: 'Pending' },
    { ...key, isActive: true, analyzedAt: new Date(2), actionStatus: 'Accepted' },
    { ...key, owner: new mongoose.Types.ObjectId(), isActive: true },
  ]);
  expect(await reconcileRecommendations(history)).toEqual({ duplicateGroups: 1, indexVerified: false });
  expect(await history.countDocuments({ isActive: true })).toBe(3);
  expect(await reconcileRecommendations(history, true)).toEqual({ duplicateGroups: 1, indexVerified: true });
  expect(await reconcileRecommendations(history, true)).toEqual({ duplicateGroups: 0, indexVerified: true });
  expect(await history.countDocuments()).toBe(4);
  expect(await history.countDocuments({ isActive: true })).toBe(2);
  expect(await history.findOne({ owner, isActive: true })).toMatchObject({ actionStatus: 'Accepted' });
  expect(await history.countDocuments({ owner, isActive: false })).toBe(2);
}, 20000);

it('CW01 enforces the real index and serializes first, unchanged and replacement runs', async () => {
  const { api, id, run, list, summary } = await fixture();
  const indexes = await Recommendation.collection.indexes();
  expect(indexes).toContainEqual(expect.objectContaining({
    key: { owner: 1, resource: 1 }, unique: true, partialFilterExpression: { isActive: true },
  }));
  async function race(n, days) {
    const results = await Promise.all(Array.from({ length: n }, () => run(days)));
    expect(new Set(results.map(row => row._id)).size).toBe(1);
    expect(await Recommendation.countDocuments({ resource: id, isActive: true })).toBe(1);
    return results[0];
  }
  const first = await race(2, 30);
  expect((await summary()).spending).toMatchObject({ currentMonthlySpending: 60.74,
    potentialMonthlySavings: 60.74, potentialAnnualSavings: 728.88 });
  const [row] = await list();
  expect(isEligibleForSimulator(row)).toBe(true);
  expect(currentRecommendations([row, { ...row, _id: 'duplicate' }])).toHaveLength(1);
  const raw = await Recommendation.findById(first._id).lean();
  const resource = await Resource.findById(id);
  const duplicate = { ...raw, _id: new mongoose.Types.ObjectId() };
  await expect(Recommendation.collection.insertOne(duplicate)).rejects.toMatchObject({ code: 11000 });
  expect(dashboardRows([resource], [raw, duplicate]).current).toHaveLength(1);
  expect(dashboardRows([resource], [{ ...raw, estimatedMonthlySavings: 100 }]).current).toHaveLength(0);
  await api('patch', 'recommendations/' + first._id + '/status').send({ actionStatus: 'Accepted' }).expect(200);
  expect(await race(4, 30)).toMatchObject({ _id: first._id, actionStatus: 'Accepted' });
  expect(await race(4, 6)).toMatchObject({ classification: 'INSUFFICIENT_DATA', actionStatus: 'Pending' });
  expect((await summary()).spending.potentialMonthlySavings).toBe(0);
  await race(2, 30);
  expect(await Recommendation.countDocuments({ resource: id, isActive: false })).toBe(2);
  expect(await Recommendation.findById(first._id)).toMatchObject({ isActive: false, actionStatus: 'Accepted' });
}, 60000);

it('CW01 rolls back archival on a failed replacement and CW02 keeps prior stale state', async () => {
  const { run, update, latest, owner, id } = await fixture();
  const original = await run();
  await update({ monthlyCostUsd: 40 });
  const save = Recommendation.prototype.save;
  const spy = vi.spyOn(Recommendation.prototype, 'save').mockImplementation(async function (options) {
    if (this.isNew) throw new Error('Injected replacement failure');
    return save.call(this, options);
  });
  try {
    await expect(analyzeSingleResource(id, owner, { windowDays: 6 })).rejects.toThrow('Injected replacement failure');
  } finally {
    spy.mockRestore();
  }
  expect((await latest()).recommendation).toMatchObject({ _id: original._id, isStale: true, isActive: true });
  expect(await Recommendation.countDocuments({ resource: id })).toBe(1);
}, 20000);

it('CW02 invalidates cost, capacity and configuration, retaining the published snapshot on failure', async () => {
  const { run, latest, update, summary, stale, id, owner } = await fixture();
  await run(7);
  expect((await latest()).analysisPeriod.windowDays).toBe(7);
  await update({ monthlyCostUsd: 0 });
  await stale();
  expect((await summary()).spending.currentMonthlySpending).toBe(0);
  await expect(analyzeSingleResource(id, owner, { windowDays: -1 })).rejects.toThrow();
  await stale();
  await update({ monthlyCostUsd: 50 });
  expect((await run()).isStale).toBe(false);
  expect((await summary()).spending.potentialMonthlySavings).toBe(50);
  await update({ vcpuCount: 4, memoryCapacityGb: 16 });
  await stale();
  await run();
  await update({ environment: 'Production' });
  await stale();
  await run();
  await Resource.updateOne({ _id: id }, { monthlyCostUsd: 0 });
  await stale();
}, 40000);

it('CW02 invalidates manual writes, deletes and successful or partial imports only on insertion', async () => {
  const { run, api, metrics, bulk, stale, latest, summary } = await fixture();
  await run();
  const a = metric('2000-01-01'), b = metric('2000-01-02');
  const created = await api('post', metrics).send(a).expect(201);
  await stale();
  await run();
  await api('delete', metrics + '/' + created.body.metric._id).expect(200);
  await stale();
  await run();
  await bulk([a]).expect(201);
  await stale();
  await run();
  const mixed = await bulk([a, b, b]).expect(207);
  expect(mixed.body.errors.map(e => e.index)).toEqual([0, 2]);
  expect(mixed.body.insertedCount).toBe(1);
  await stale();
  await run();
  await bulk([a, b]).expect(409);
  expect((await latest()).isStale).toBe(false);
  expect((await summary()).spending.potentialMonthlySavings).toBe(60.74);
}, 40000);

it('CW02 concurrent input writes cannot leave an outdated result fresh', async () => {
  const { run, bulk, update, latest, summary, id } = await fixture(false);
  const [item] = buildSyntheticDemoDataset();
  await run();
  await Promise.all([run(), bulk(item.metrics).expect(201), update({ monthlyCostUsd: 25 }), run()]);
  const result = await latest();
  if (result.isStale) {
    expect((await summary()).spending.potentialMonthlySavings).toBe(0);
  } else {
    expect(result.recommendation).toMatchObject({ currentMonthlyCost: 25, classification: 'IDLE',
      inputRevision: (await Resource.findById(id)).inputRevision });
    expect(result.completeness.availableDays).toBe(30);
  }
  expect(await run()).toMatchObject({ isStale: false, estimatedMonthlySavings: 25 });
  const expired = await Recommendation.updateOne({ resource: id, isActive: true },
    { 'analysisPeriod.endDate': '2000-01-01T00:00:00.000Z' });
  expect(expired.modifiedCount).toBe(1);
  expect((await latest()).isStale).toBe(true);
}, 30000);

it('CW03 rejects impossible dates through both endpoints without persisting rollover dates', async () => {
  const { api, metrics, bulk, id } = await fixture(false);
  for (const date of ['2026-02-30', '2026-02-29', '2026-04-31', '2026-02-30T01:20:00Z']) {
    await api('post', metrics).send(metric(date)).expect(400);
    await bulk([metric('2024-02-29'), metric(date)]).expect(400);
  }
  expect(await UsageMetric.countDocuments({ resource: id })).toBe(0);
  await api('post', metrics).send(metric('2024-02-29')).expect(201);
  await bulk([metric('2026-03-02'), metric('2026-04-30')]).expect(201);
  expect(await UsageMetric.countDocuments({ resource: id })).toBe(3);
}, 20000);

it('verifies demo totals using persisted application data', async () => {
  const { api, summary } = await account();
  await api('post', 'demo/seed').expect(201);
  const result = await summary();
  expect(result.analyzedResources).toBe(12);
  expect(result.spending).toMatchObject({ currentMonthlySpending: 839.74, potentialMonthlySavings: 262.45,
    potentialAnnualSavings: 3149.40, estimatedOptimizedMonthlySpending: 577.29,
    rightsizingMonthlySavings: 140.97, conditionalIdleMonthlySavings: 121.48 });
}, 45000);
