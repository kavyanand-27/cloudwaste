import { describe, it, expect, vi } from 'vitest';
import { getHealth } from '../src/controllers/health.controller.js';

describe('Health Controller', () => {
  it('returns status ok and service metadata', () => {
    const req = {};
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const res = { status };

    getHealth(req, res);

    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'ok',
        service: 'cloudwaste-backend',
      })
    );
  });
});
