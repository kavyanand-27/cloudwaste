import { it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { assertTestTarget } from './testDatabase.js';
import { allowedOrigins, validateEnvironment } from '../src/config/environment.js';

it('loads .env before creating the app, enforces CORS and rate limits outside tests', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'cw-config-'));
  const path = join(cwd, '.env');
  const appUrl = pathToFileURL(join(process.cwd(), 'src/app.js')).href;
  const requestUrl = pathToFileURL(join(process.cwd(), 'node_modules/supertest/index.js')).href;
  writeFileSync(path, 'CORS_ORIGIN=https://frontend.example\n');
  try {
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', [
      'import app from ' + JSON.stringify(appUrl),
      'import request from ' + JSON.stringify(requestUrl),
      "await request(app).get('/api/health').set('Origin','https://frontend.example').expect(200).expect('Access-Control-Allow-Origin','https://frontend.example')",
      "await request(app).options('/api/health').set('Origin','https://frontend.example').expect(204)",
      "await request(app).get('/api/health').set('Origin','http://localhost:5173').expect(403)",
      "for (let n=1;n<=31;n++) await request(app).post('/api/auth/login').send({}).expect(n===31?429:400)",
    ].join(';\n')], { cwd, env: { NODE_ENV: 'production', SystemRoot: process.env.SystemRoot || '' }, timeout: 15000 });
    expect(child.status).toBe(0);
  } finally {
    unlinkSync(path);
    rmdirSync(cwd);
  }
}, 20000);

it('rejects missing configuration, wildcard origins and ambiguous JWT lifetimes', () => {
  const env = { MONGODB_URI: 'mongodb://localhost/example', JWT_SECRET: randomBytes(32).toString('hex') };
  expect(validateEnvironment(env)).toBe(5000);
  expect(allowedOrigins(env)).toEqual(['http://localhost:5173']);
  for (const patch of [{ NODE_ENV: 'production' }, { CORS_ORIGIN: '*' }, { CORS_ORIGIN: 'https://*.example' },
    { JWT_SECRET: '' }, { MONGODB_URI: '' }, { JWT_EXPIRES_IN: '3600' }, { PORT: '-1' }]) {
    expect(() => validateEnvironment({ ...env, ...patch })).toThrow();
  }
});

it('rejects invalid, expired and non-expiring tokens and disables sensitive response caching', async () => {
  const key = process.env.JWT_SECRET;
  const payload = { sub: 'a'.repeat(24) };
  for (const token of ['invalid', jwt.sign(payload, key, { expiresIn: -1 }), jwt.sign(payload, key)]) {
    await request(app).get('/api/auth/me').set('Authorization', 'Bearer ' + token)
      .expect(401).expect('Cache-Control', 'no-store').expect('X-Content-Type-Options', 'nosniff');
  }
});

it('refuses shared targets, changed leases and non-test execution', () => {
  const id = 'cw_test_' + 'e'.repeat(24);
  const env = { VITEST: 'true', NODE_ENV: 'test' };
  expect(() => assertTestTarget(id, id, env)).not.toThrow();
  expect(() => assertTestTarget('primary', 'primary', env)).toThrow();
  expect(() => assertTestTarget(id, 'another', env)).toThrow();
  expect(() => assertTestTarget(id, id, { ...env, NODE_ENV: 'production' })).toThrow();
  expect(() => assertTestTarget(id, id, { ...env, MONGODB_URI: 'mongodb://localhost/' + id })).toThrow();
});
