import '../src/config/environment.js';
import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

let lease;

export function assertTestTarget(name, expected, env = process.env) {
  if (env.NODE_ENV !== 'test' || env.VITEST !== 'true' ||
      !/^cw_test_[a-f0-9]{24}$/.test(name) || name !== expected) {
    throw new Error('Refusing unsafe test database target.');
  }
  for (const uri of [env.MONGODB_URI, env.TEST_MONGODB_URI].filter(Boolean)) {
    if (!/^mongodb(?:\+srv)?:\/\/[^/]+/.test(uri)) throw new Error('Invalid database configuration.');
    const path = uri.split('?')[0].split('/').slice(3).join('/');
    if (decodeURIComponent(path).toLowerCase() === name) throw new Error('Configured database is protected.');
  }
}

export async function connectTestDatabase() {
  const name = 'cw_test_' + randomBytes(12).toString('hex');
  assertTestTarget(name, name);
  const uri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
  if (!uri || mongoose.connection.readyState !== 0) throw new Error('Test connection unavailable.');
  try {
    await mongoose.connect(uri, { dbName: name, serverSelectionTimeoutMS: 10000 });
    const { db } = mongoose.connection;
    assertTestTarget(db.databaseName, name);
    lease = { db, name };
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  } catch {
    await mongoose.disconnect();
    throw new Error('Isolated test database initialization failed. Check connectivity and test permissions.');
  }
}

export async function disconnectTestDatabase() {
  if (!lease) return;
  const { name, db } = lease;
  lease = undefined;
  try {
    if (db !== mongoose.connection.db) throw new Error('Test database connection changed.');
    assertTestTarget(db.databaseName, name);
    await db.dropDatabase();
  } finally {
    await mongoose.disconnect();
  }
}
