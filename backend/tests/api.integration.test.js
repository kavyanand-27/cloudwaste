import { connectTestDatabase, disconnectTestDatabase } from './testDatabase.js';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';



describe('CloudWaste Phase 02 API Integration Tests', () => {
  const suffix = Date.now();
  const userAEmail = `test-a-${suffix}@example.com`;
  const userBEmail = `test-b-${suffix}@example.com`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = '';
  let resourceId = '';
  let metricId = '';

  beforeAll(async () => {
    await connectTestDatabase();
  }, 15000);

  afterAll(disconnectTestDatabase, 20000);

  describe('Authentication', () => {
    it('registers a new user and never returns passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test User A',
        email: userAEmail,
        password,
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe(userAEmail);
      expect(res.body.user.passwordHash).toBeUndefined();

      tokenA = res.body.token;
      userAId = res.body.user.id;
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Duplicate User',
        email: userAEmail.toUpperCase(),
        password,
      });
      expect(res.status).toBe(409);
    });

    it('logs in with valid credentials and rejects invalid credentials', async () => {
      const ok = await request(app).post('/api/auth/login').send({
        email: userAEmail,
        password,
      });
      expect(ok.status).toBe(200);
      expect(ok.body.token).toBeTruthy();

      const bad = await request(app).post('/api/auth/login').send({
        email: userAEmail,
        password: 'WrongPassword1',
      });
      expect(bad.status).toBe(401);
    });

    it('requires valid JWT for /api/auth/me', async () => {
      const missing = await request(app).get('/api/auth/me');
      expect(missing.status).toBe(401);

      const invalid = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(invalid.status).toBe(401);

      const valid = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(valid.status).toBe(200);
      expect(valid.body.user.email).toBe(userAEmail);
      expect(valid.body.user.passwordHash).toBeUndefined();
    });
  });

  describe('Resource Management & Cross-User Isolation', () => {
    it('registers User B for cross-user isolation tests', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test User B',
        email: userBEmail,
        password,
      });
      expect(res.status).toBe(201);
      tokenB = res.body.token;
    });

    it('rejects invalid resource data', async () => {
      const res = await request(app)
        .post('/api/resources')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          resourceName: '',
          cloudProvider: 'InvalidCloud',
          monthlyCostUsd: -5,
        });
      expect(res.status).toBe(400);
    });

    it('creates, retrieves, filters, and updates a resource', async () => {
      const created = await request(app)
        .post('/api/resources')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          resourceName: 'api-server-prod',
          cloudProvider: 'AWS',
          resourceType: 'EC2',
          instanceType: 't3.large',
          region: 'us-east-1',
          environment: 'Production',
          vcpuCount: 2,
          memoryCapacityGb: 8,
          monthlyCostUsd: 75,
        });

      expect(created.status).toBe(201);
      resourceId = created.body.resource._id;
      expect(created.body.resource.owner).toBe(userAId);

      const list = await request(app)
        .get('/api/resources?cloudProvider=AWS&search=api-server')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(list.status).toBe(200);
      expect(list.body.items.length).toBe(1);

      const updated = await request(app)
        .put(`/api/resources/${resourceId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ monthlyCostUsd: 65 });
      expect(updated.status).toBe(200);
      expect(updated.body.resource.monthlyCostUsd).toBe(65);
    });

    it('prevents cross-user access to resources', async () => {
      const getRes = await request(app)
        .get(`/api/resources/${resourceId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(getRes.status).toBe(403);

      const delRes = await request(app)
        .delete(`/api/resources/${resourceId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(delRes.status).toBe(403);
    });
  });

  describe('Historical Usage Metrics', () => {
    it('creates a daily metric and rejects duplicate same-day metric with 409', async () => {
      const created = await request(app)
        .post(`/api/resources/${resourceId}/metrics`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          date: '2026-12-01T09:15:00.000Z',
          cpuUtilizationPercent: 0,
          memoryUtilizationPercent: 35.5,
        });
      expect(created.status).toBe(201);
      metricId = created.body.metric._id;

      const dup = await request(app)
        .post(`/api/resources/${resourceId}/metrics`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          date: '2026-12-01T22:00:00.000Z',
          cpuUtilizationPercent: 10,
          memoryUtilizationPercent: 40,
        });
      expect(dup.status).toBe(409);
    });

    it('rejects invalid utilization values', async () => {
      const res = await request(app)
        .post(`/api/resources/${resourceId}/metrics`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          date: '2026-12-02T00:00:00.000Z',
          cpuUtilizationPercent: 120,
          memoryUtilizationPercent: -1,
        });
      expect(res.status).toBe(400);
    });

    it('validates and imports bulk metrics with partial-write reporting', async () => {
      const res = await request(app)
        .post(`/api/resources/${resourceId}/metrics/bulk`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          metrics: [
            { date: '2026-12-01T10:00:00.000Z', cpuUtilizationPercent: 5, memoryUtilizationPercent: 20 },
            { date: '2026-12-02T10:00:00.000Z', cpuUtilizationPercent: 15, memoryUtilizationPercent: 30 },
            { date: '2026-12-03T10:00:00.000Z', cpuUtilizationPercent: 25, memoryUtilizationPercent: 40 },
          ],
        });
      expect(res.status).toBe(207);
      expect(res.body.insertedCount).toBe(2);
      expect(res.body.failedCount).toBe(1);
    });

    it('filters metrics by date range in chronological order', async () => {
      const res = await request(app)
        .get(`/api/resources/${resourceId}/metrics?startDate=2026-12-02&endDate=2026-12-03`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.status).toBe(200);
      expect(res.body.metrics.length).toBe(2);
      expect(new Date(res.body.metrics[0].date).toISOString()).toBe('2026-12-02T00:00:00.000Z');
      expect(new Date(res.body.metrics[1].date).toISOString()).toBe('2026-12-03T00:00:00.000Z');
    });

    it('deletes a metric and cascades on resource deletion', async () => {
      const delMetric = await request(app)
        .delete(`/api/resources/${resourceId}/metrics/${metricId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(delMetric.status).toBe(200);

      const delResource = await request(app)
        .delete(`/api/resources/${resourceId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(delResource.status).toBe(200);
      expect(delResource.body.deletedMetricsCount).toBe(2);
      resourceId = '';
    });
  });
});
