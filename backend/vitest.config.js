import { randomBytes } from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { JWT_SECRET: randomBytes(32).toString('hex'), JWT_EXPIRES_IN: '1h' },
  },
});
