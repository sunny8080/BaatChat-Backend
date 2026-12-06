import { test, expect } from '@playwright/test';

test.describe('Health API', () => {
  test('should return successful health status', async ({ request }) => {
    const response = await request.get('/api/v1/health');

    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(body).toEqual({
      status: 'ok',
    });
  });
});
