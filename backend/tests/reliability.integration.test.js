import { it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { connectTestDatabase, disconnectTestDatabase } from './testDatabase.js';
import app from '../src/app.js';
import Resource from '../src/models/Resource.js';
import UsageMetric from '../src/models/UsageMetric.js';
import Recommendation from '../src/models/Recommendation.js';
import { buildSyntheticDemoDataset } from '../src/data/demoDataset.js';
import { deleteResource } from '../src/services/resource.service.js';
import { analyzeSingleResource } from '../src/services/analysisOrchestration.service.js';
import { createMetric } from '../src/services/metric.service.js';

beforeAll(connectTestDatabase, 30000);
afterAll(disconnectTestDatabase, 20000);

async function register(password = crypto.randomUUID() + 'A1', status = 201) {
  const email = crypto.randomUUID() + '@example.com';
  const { body } = await request(app).post('/api/auth/register').send({ name: 'Security', email, password }).expect(status);
  const api = (method, path) => request(app)[method]('/api/' + path).set('Authorization', 'Bearer ' + body.token);
  return { api, owner: body.user?.id, email };
}

for (const unicode of [false, true]) {
  it.each([71, 72, 73])('enforces ' + (unicode ? 'multibyte' : 'ASCII') + ' password at %i bytes', async bytes => {
    const prefix = unicode ? 'Aa1' + String.fromCodePoint(0x1f30d).repeat(15) : 'Aa1';
    const password = prefix + 'b'.repeat(bytes - Buffer.byteLength(prefix));
    expect(Buffer.byteLength(password)).toBe(bytes);
    const { email } = await register(password, bytes > 72 ? 400 : 201);
    await request(app).post('/api/auth/login').send({ email, password }).expect(bytes > 72 ? 400 : 200);
    if (bytes === 72) await request(app).post('/api/auth/login').send({ email, password: password + 'z' }).expect(400);
  }, 15000);
}

async function setup() {
  const { api, owner } = await register();
  const [item] = buildSyntheticDemoDataset();
  const { id } = await Resource.create({ ...item.resource, owner });
  const path = 'resources/' + id;
  await api('post', path + '/metrics/bulk').send({ metrics: item.metrics }).expect(201);
  const run = async (windowDays = 30) =>
    (await api('post', 'analysis/' + path).send({ windowDays }).expect(200)).body.recommendation;
  const patch = (rec, actionStatus) => api('patch', 'recommendations/' + rec._id + '/status').send({ actionStatus });
  const summary = async () => (await api('get', 'dashboard/summary').expect(200)).body;
  return { api, owner, id, run, patch, summary, path, first: await run() };
}

it('preserves historical status, rejects foreign, stale and archived writes and resets material decisions', async () => {
  const { api, first, run, patch, path } = await setup();
  await patch(first, 'Accepted').expect(200);
  await api('put', path).send({ environment: 'Production' }).expect(200);
  await patch(first, 'Implemented').expect(409);
  const next = await run();
  expect(next._id).not.toBe(first._id);
  expect(next.actionStatus).toBe('Pending');
  await patch(first, 'Dismissed').expect(409);
  const foreign = await register();
  await foreign.api('patch', 'recommendations/' + first._id + '/status').send({ actionStatus: 'Pending' }).expect(403);
  expect(await Recommendation.findById(first._id)).toMatchObject({ actionStatus: 'Accepted', isActive: false });
}, 30000);

it('serializes competing replacement and status requests', async () => {
  const { run, patch, first, id } = await setup();
  const [next, response] = await Promise.all([run(6), patch(first, 'Accepted')]);
  expect([200, 409]).toContain(response.status);
  expect(next.actionStatus).toBe('Pending');
  expect(await Recommendation.countDocuments({ resource: id, isActive: true })).toBe(1);
  expect(await Recommendation.findById(first._id)).toMatchObject({
    isActive: false, actionStatus: response.status === 200 ? 'Accepted' : 'Pending',
  });
}, 30000);

it('separates user-reported estimates from pending, dismissed and stale opportunities', async () => {
  const { patch, first, summary, api, path } = await setup();
  for (const status of ['Accepted', 'Dismissed', 'Implemented']) {
    await patch(first, status).expect(200);
    const data = await summary();
    expect(data.spending).not.toHaveProperty('realizedMonthlySavings');
    expect(data.spending.userMarkedImplementedMonthlyEstimate).toBe(status === 'Implemented' ? 60.74 : 0);
    expect(data.spending.potentialMonthlySavings).toBe(status === 'Accepted' ? 60.74 : 0);
    expect(data.topOptimizationOpportunities.length).toBe(status === 'Accepted' ? 1 : 0);
    expect(data.resourcesRequiringOptimization).toBe(status === 'Accepted' ? 1 : 0);
  }
  await api('put', path).send({ monthlyCostUsd: 0 }).expect(200);
  expect((await summary()).spending.userMarkedImplementedMonthlyEstimate).toBe(0);
}, 30000);

async function counts(id) {
  return Promise.all([Resource.countDocuments({ _id: id }), UsageMetric.countDocuments({ resource: id }),
    Recommendation.countDocuments({ resource: id })]);
}

it('rolls back both child deletes, rejects foreign deletion and then removes all owned history', async () => {
  const { api, owner, id, path, run } = await setup();
  await run(6);
  const foreign = await register();
  await foreign.api('delete', path).expect(403);
  expect(await counts(id)).toEqual([1, 30, 2]);
  const spy = vi.spyOn(Resource, 'deleteOne').mockRejectedValueOnce(new Error('Injected cascade failure'));
  try {
    await expect(deleteResource(id, owner)).rejects.toThrow('Injected cascade failure');
  } finally {
    spy.mockRestore();
  }
  expect(await counts(id)).toEqual([1, 30, 2]);
  const result = await api('delete', path).expect(200);
  expect(result.body).toMatchObject({ deletedMetricsCount: 30, deletedRecommendationsCount: 2 });
  expect(await counts(id)).toEqual([0, 0, 0]);
}, 30000);

it('races deletion against analysis and ingestion without orphans', async () => {
  const { id, owner } = await setup();
  const [deleted, ...others] = await Promise.allSettled([
    deleteResource(id, owner), analyzeSingleResource(id, owner),
    createMetric(id, owner, { date: '2000-01-01', cpuUtilizationPercent: 2, memoryUtilizationPercent: 1 }),
  ]);
  expect(deleted.status).toBe('fulfilled');
  for (const task of others) {
    if (task.status === 'rejected') expect(task.reason.statusCode).toBe(404);
  }
  expect(await counts(id)).toEqual([0, 0, 0]);
}, 30000);

it('races demo requests, preserves owner isolation and reconciles the entire dataset', async () => {
  const { api, owner } = await register();
  const foreign = await register();
  const seed = client => client('post', 'demo/seed').expect(201);
  const [a,b,c] = await Promise.all([seed(api), seed(api), seed(foreign.api)]);
  expect(a.body.createdResources + b.body.createdResources).toBe(12);
  expect(a.body.createdMetrics + b.body.createdMetrics).toBe(307);
  expect(c.body.createdResources).toBe(12);
  expect((await seed(api)).body).toMatchObject({createdResources: 0, createdMetrics: 0});
  const rows = await Resource.find({owner});
  expect(rows).toHaveLength(12);
  expect(await UsageMetric.countDocuments({resource: { $in: rows.map(r => r.id) }})).toBe(307);
  const decisions = await Recommendation.find({owner,isActive:true});
  expect(decisions).toHaveLength(12);
  const counts = Object.values(Object.groupBy(decisions, r => r.classification)).map(group => group.length);
  expect(counts).toEqual([2,2,2,2,2,2]);
  expect((await api('get','dashboard/summary')).body.spending.potentialMonthlySavings).toBe(262.45);
  await expect(Resource.create({...buildSyntheticDemoDataset()[0].resource,owner})).rejects.toMatchObject({code:11000});
},60000);

it('recovers an interrupted seed without duplicate identities', async () => {
  const {api,owner} = await register();
  const spy = vi.spyOn(UsageMetric,'insertMany').mockRejectedValueOnce(new Error('fixture'));
  try { await api('post','demo/seed').expect(500); } finally { spy.mockRestore(); }
  expect(await Resource.countDocuments({owner})).toBe(1);
  expect((await api('post','demo/seed').expect(201)).body).toMatchObject({createdResources:11,createdMetrics:307});
},30000);

it('overlapping workspace and individual analyses retain exactly one decision per resource', async () => {
  const { api, owner, run } = await setup();
  await Resource.create({...buildSyntheticDemoDataset()[1].resource,owner});
  const all = () => api('post','analysis/run').expect(200);
  const [a,b] = await Promise.all([all(),all(),run()]);
  for (const response of [a,b]) expect(response.body).toMatchObject({analyzedCount:2,failedCount:0});
  expect(await Recommendation.countDocuments({owner,isActive:true})).toBe(2);
},20000);

it('reports only committed successes on partial failure and safely retries', async () => {
  const {api,owner} = await register();
  for (const {resource} of buildSyntheticDemoDataset().slice(0,4)) await Resource.create({...resource,owner});
  const spy = vi.spyOn(Recommendation.prototype,'save').mockRejectedValueOnce(new Error('private diagnostic'));
  try {
    const {body} = await api('post','analysis/run').expect(207);
    expect(body).toMatchObject({analyzedCount:3,failedCount:1});
    expect(body.results).toHaveLength(3);
    expect(JSON.stringify(body)).not.toContain('private diagnostic');
    expect(await Recommendation.countDocuments({owner,resource:body.failures[0].resourceId})).toBe(0);
    expect(await Recommendation.countDocuments({owner})).toBe(3);
  } finally { spy.mockRestore(); }
  expect((await api('post','analysis/run').expect(200)).body.analyzedCount).toBe(4);
},20000);

it('bounds details to chart days and recent records and reads only the requested analysis window', async () => {
  const {api,id,owner,path} = await setup();
  const days = Array.from({length:100}, (_,i) => ({
    resource:id, date:new Date(Date.now() - (100+i)*86400000),
    cpuUtilizationPercent:95, memoryUtilizationPercent:95,
  }));
  await UsageMetric.insertMany(days);
  const details = await api('get',path+'/metrics?view=details').expect(200);
  expect(details.body.metrics).toHaveLength(30);
  expect((await api('get',path+'/metrics')).body.metrics).toHaveLength(130);
  await api('get',path+'/metrics?view=details&startDate=2026-01-01').expect(400);
  const spy = vi.spyOn(UsageMetric,'find');
  try {
    const result = await analyzeSingleResource(id,owner,{windowDays:7});
    const { $gte, $lte } = spy.mock.calls[0][0].date;
    expect(+$lte - +$gte).toBe(6*86400000);
    expect(result.recommendation.classification).toBe('IDLE');
  } finally { spy.mockRestore(); }
},15000);
