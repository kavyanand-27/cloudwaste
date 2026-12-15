import { connectTestDatabase, disconnectTestDatabase } from './testDatabase.js';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import Recommendation from '../src/models/Recommendation.js';



describe('Phase 03 Step 3.5 – Analysis, Dashboard, Recommendations, Catalogue & Demo', () => {
  const suffix = Date.now();
  const userEmail = `p35-user-${suffix}@example.com`;
  const otherEmail = `p35-other-${suffix}@example.com`;
  const password = 'Password123';

  let token = '';
  let otherToken = '';
  let userId = '';
  let manualResourceId = '';

  beforeAll(async () => {
    await connectTestDatabase();

    const resA = await request(app).post('/api/auth/register').send({
      name: 'P35 User',
      email: userEmail,
      password,
    });
    token = resA.body.token;
    userId = resA.body.user.id;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'P35 Other',
      email: otherEmail,
      password,
    });
    otherToken = resB.body.token;
  }, 20000);

  afterAll(disconnectTestDatabase, 20000);

  it('seeds 12 synthetic demo resources, classifies all 6 categories, and is idempotent', async () => {
    // Create a manual resource first to ensure demo seed does not overwrite/delete it
    const manualRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${token}`)
      .send({
        resourceName: 'manual-custom-vm',
        cloudProvider: 'AWS',
        resourceType: 'EC2',
        instanceType: 't3.micro',
        region: 'us-east-1',
        environment: 'Development',
        vcpuCount: 2,
        memoryCapacityGb: 1,
        monthlyCostUsd: 7.59,
      });
    expect(manualRes.status).toBe(201);
    manualResourceId = manualRes.body.resource._id;

    const seed1 = await request(app)
      .post('/api/demo/seed')
      .set('Authorization', `Bearer ${token}`);
    expect(seed1.status).toBe(201);
    expect(seed1.body.synthetic).toBe(true);
    expect(seed1.body.createdResources).toBe(12);
    expect(seed1.body.recommendationsGenerated).toBe(12);

    // Repeat seed -> 0 new resources created
    const seed2 = await request(app)
      .post('/api/demo/seed')
      .set('Authorization', `Bearer ${token}`);
    expect(seed2.status).toBe(201);
    expect(seed2.body.createdResources).toBe(0);
    expect(seed2.body.existingResources).toBe(12);

    // Manual resource still exists
    const manualCheck = await request(app)
      .get(`/api/resources/${manualResourceId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(manualCheck.status).toBe(200);
  }, 30000);

  it('analyzes a resource without usage records gracefully as INSUFFICIENT_DATA', async () => {
    const res = await request(app)
      .post(`/api/analysis/resources/${manualResourceId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.recommendation.classification).toBe('INSUFFICIENT_DATA');
  });

  it('runs full analysis without creating duplicate active recommendations', async () => {
    const run = await request(app)
      .post('/api/analysis/run')
      .set('Authorization', `Bearer ${token}`);
    expect(run.status).toBe(200);
    expect(run.body.analyzedCount).toBe(13);

    const activeCount = await Recommendation.countDocuments({
      owner: userId,
      isActive: true,
    });
    expect(activeCount).toBe(13);
  }, 20000);

  it('returns dashboard summary with all 6 classifications and no double-counting', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.totalResources).toBe(13);
    expect(res.body.analyzedResources).toBe(13);

    const dist = res.body.distributions.classification;
    expect(dist.IDLE).toBe(2);
    expect(dist.UNDERUTILIZED).toBe(2);
    expect(dist.BURSTY).toBe(2);
    expect(dist.HEALTHY).toBe(2);
    expect(dist.OVERLOADED).toBe(2);
    expect(dist.INSUFFICIENT_DATA).toBe(3); // 2 demo + 1 manual without metrics
    expect(res.body.spending.potentialMonthlySavings).toBeGreaterThan(0);
    expect(res.body.spending.potentialAnnualSavings).toBeCloseTo(
      res.body.spending.potentialMonthlySavings * 12,
      2
    );

    const heatmap = await request(app)
      .get('/api/dashboard/heatmap?days=30&limit=20')
      .set('Authorization', `Bearer ${token}`);
    expect(heatmap.status).toBe(200);
    expect(heatmap.body.dates.length).toBe(30);
    expect(heatmap.body.resources.length).toBe(13);
  });

  it('supports recommendation filtering, sorting, status updates, and ownership checks', async () => {
    const list = await request(app)
      .get('/api/recommendations?classification=UNDERUTILIZED&sortBy=savings&order=desc')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.items.length).toBe(2);

    const recId = list.body.items[0]._id;

    // Cross-user access blocked
    const cross = await request(app)
      .get(`/api/recommendations/${recId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(cross.status).toBe(403);

    // Status update
    const patched = await request(app)
      .patch(`/api/recommendations/${recId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ actionStatus: 'Accepted' });
    expect(patched.status).toBe(200);
    expect(patched.body.recommendation.actionStatus).toBe('Accepted');
  });

  it('exposes pricing catalogue with provider and region filtering', async () => {
    const res = await request(app)
      .get('/api/catalogue?cloudProvider=AWS&region=us-east-1')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.disclaimer).toContain('Illustrative');
    expect(res.body.items.length).toBeGreaterThanOrEqual(5);
  });
});
