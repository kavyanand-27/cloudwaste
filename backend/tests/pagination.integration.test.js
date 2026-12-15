import { connectTestDatabase, disconnectTestDatabase } from './testDatabase.js';
import { loadCurrentRecommendations, filterRecommendations, selectEligible } from '../../frontend/src/services/recommendations.js';
import { resolveResources, parseMetricsCsv, rejectionCsv } from '../../frontend/src/services/csv.js';
import { previewMetrics } from '../../frontend/src/services/previewMetrics.js';
import { importMetrics } from '../../frontend/src/services/importMetrics.js';
import { beforeAll, afterAll, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import Resource from '../src/models/Resource.js';
import Recommendation from '../src/models/Recommendation.js';
import UsageMetric from '../src/models/UsageMetric.js';
import { buildSyntheticDemoDataset } from '../src/data/demoDataset.js';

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

async function fleet(owner) {
  const [sample] = buildSyntheticDemoDataset();
  const resources = await Resource.insertMany(Array.from({ length: 106 }, (_, i) => ({
    ...sample.resource, owner, isDemo: false, demoKey: null, resourceName: 'vm-' + String(i).padStart(3, '0'),
    monthlyCostUsd: i + 1, environment: i === 105 ? 'Production' : 'Testing',
  })));
  const records = resources.map((r, i) => ({
    resource: r._id, owner, classification: 'IDLE', inputRevision: i === 1 ? 3 : 0,
    analysisPeriod: { endDate: new Date().toISOString() }, recommendedAction: 'Review', explanation: 'Fixture',
    heuristicConfidenceScore: 90, riskLevel: i === 105 ? 'High' : 'Low', priorityScore: 100 - Math.min(i, 100),
    currentMonthlyCost: i + 1, estimatedOptimizedMonthlyCost: 0, estimatedMonthlySavings: i + 1,
  }));
  await Recommendation.insertMany([...records, { ...records[0], isActive: false }]);
  return resources;
}

it('paginates 106 owned resources, resolves derived filters and enforces ownership beyond page one', async () => {
  const { api, owner, summary } = await account();
  const other = await account();
  const resources = await fleet(owner);
  const id = resources[105].id;
  const foreign = await Resource.create({ ...buildSyntheticDemoDataset()[0].resource, owner: other.owner });
  const inventory = async params => (await api('get', 'resources').query({
    inventory: 1, sortBy: 'resourceName', order: 'asc', limit: 100, ...params,
  }).expect(200)).body;
  const first = await inventory({});
  const second = await inventory({ page: 2 });
  expect(first.pagination).toMatchObject({ total: 106, totalPages: 2 });
  expect(first.items).toHaveLength(100);
  expect(second.items).toHaveLength(6);
  expect(second.items.at(-1)._id).toBe(id);
  expect((await inventory({ search: 'VM-105', environment: 'Production' })).items[0]._id).toBe(id);
  expect((await inventory({ classification: 'STALE' })).pagination.total).toBe(1);
  for (const sortBy of ['savings', 'monthlyCostUsd']) {
    const sorted = await inventory({ sortBy, order: 'desc', classification: 'IDLE' });
    expect(sorted.items[0]._id).toBe(id);
    expect(sorted.pagination.total).toBe(105);
  }
  const lookup = async ids => (await api('post', 'resources/lookup').send({ ids }).expect(200)).body;
  const map = await resolveResources([{ resource_id: id }, { resource_id: foreign.id }], lookup);
  expect([...map.keys()]).toEqual([id]);
  await api('post', 'resources/lookup').send({ ids: Array(101).fill(id) }).expect(400);
  await other.api('post', 'resources/' + id + '/metrics/bulk').send({ metrics: [
    { date: '2026-01-01', cpuUtilizationPercent: 0, memoryUtilizationPercent: 0 },
  ] }).expect(403);
  expect((await summary()).spending.potentialMonthlySavings).toBe(5669);

  const list = async params => (await api('get', 'recommendations').query(params).expect(200)).body;
  const recommendations = await loadCurrentRecommendations(list);
  expect(recommendations).toHaveLength(105);
  expect(recommendations.at(-1).resource._id).toBe(id);
  expect(recommendations.every((r, i) => i === 0 || recommendations[i - 1].priorityScore >= r.priorityScore)).toBe(true);
  const matches = filterRecommendations({ recommendations, search: 'VM-105', riskFilter: 'High' });
  expect(matches.map(r => r.resource._id)).toEqual([id]);
  const sorted = filterRecommendations({ recommendations, search: '', sortBy: 'estimatedMonthlySavings', sortOrder: 'desc' });
  expect(sorted[0].resource._id).toBe(id);
  let selected = selectEligible(new Set(), recommendations.slice(0, 25));
  selected = selectEligible(selected, matches);
  expect(selected.size).toBe(26);
  selected = selectEligible(selected, recommendations);
  expect(selected.size).toBe(105);
  expect(recommendations.filter(r => selected.has(r._id)).reduce((sum, r) => sum + r.estimatedMonthlySavings, 0)).toBe(5669);
  for (const query of ['limit=101', 'page=-1', 'limit=1.5', 'sortBy=wrong', 'actionStatus=unknown']) {
    await api('get', 'recommendations?' + query).expect(400);
  }
}, 35000);

it('replays the nine-row audit upload and accounts for every row on repeat', async () => {
  const { owner, api } = await account();
  const { id } = await Resource.create({ ...buildSyntheticDemoDataset()[0].resource, owner });
  const path = 'resources/' + id + '/metrics/bulk';
  const send = async (resourceId, metrics) => {
    expect(resourceId).toBe(id);
    const res = await api('post', path).send({ metrics });
    if (res.status === 409) throw { response: { status: 409, data: res.body } };
    return { status: res.status, ...res.body };
  };
  await send(id, [{ date: '2026-12-01', cpuUtilizationPercent: 0, memoryUtilizationPercent: 0 }]);
  await api('post', 'analysis/resources/' + id).send({ windowDays: 30 }).expect(200);
  const csv = ['resource_id,date,cpu,memory', ...[
    ['2026-12-01','0'],['2026-12-02','2'],['2026-12-02','2'],['2026-12-03',''],
    ['2026-12-04','101'],['2026-02-30','2'],['bad','2'],['2026-12-05','3,4'],
  ].map(([d,v]) => [id,d,0,v].join(',')), 'unknown,2026-12-02,5,6'].join('\n');
  const rows = previewMetrics(parseMetricsCsv(csv), new Map([[id, {}]]));
  const result = await importMetrics(rows, send);
  expect(result).toMatchObject({ total: 9, imported: 1, duplicate: 2, invalid: 6, uncertain: 0 });
  expect(result.rejectedReport.map(r => r.rowNumber)).toEqual([2,4,5,6,7,8,9,10]);
  expect(rejectionCsv(result.rejectedReport).split('\r\n')).toHaveLength(9);
  expect((await api('get', 'analysis/resources/' + id)).body.isStale).toBe(true);
  const repeat = await importMetrics(rows, send);
  expect(repeat).toMatchObject({ imported: 0, duplicate: 3, invalid: 6 });
  expect(repeat.rejectedReport).toHaveLength(9);
  expect(await UsageMetric.countDocuments({ resource: id })).toBe(2);
}, 20000);
