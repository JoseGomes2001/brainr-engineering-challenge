import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitForm } from './submitForm';

describe('submitForm', () => {
  afterEach(() => {
    // Put the real (mock-server) fetch back, so the other tests are not affected.
    vi.restoreAllMocks();
  });

  it('returns a network error when the request never gets a response', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await submitForm('/api/production-orders', { quantity: 100 });

    expect(result).toEqual({
      errors: {
        fieldErrors: {},
        formErrors: ['Could not reach the server. Please try again.',],
      },
      ok: false,
    });
  });
});