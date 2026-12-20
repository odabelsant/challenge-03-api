import { APIRequestContext, request as playwrightRequest, test as base } from '@playwright/test';

type WorkerFixtures = {
  /**
   * Worker-scoped APIRequestContext that reuses an established HTTP/TLS keep-alive
   * connection across tests in the same worker without sharing test data.
   */
  warmApiRequest: APIRequestContext;
};

export const test = base.extend<object, WorkerFixtures>({
  warmApiRequest: [
    async ({}, use) => {
      const baseURL = (
        process.env.API_BASE_URL || 'https://rahulshettyacademy.com/Library'
      ).replace(/\/+$/, '');

      const context = await playwrightRequest.newContext({
        extraHTTPHeaders: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      });

      // Read-only, idempotent warmup request to establish DNS + TCP + TLS once per worker
      const warmupResponse = await context.get(`${baseURL}/GetBook.php`, {
        params: { ID: '999999warmup' },
      });
      await warmupResponse.text();

      await use(context);
      await context.dispose();
    },
    { scope: 'worker' },
  ],
});

export { expect } from '@playwright/test';
