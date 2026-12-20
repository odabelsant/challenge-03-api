import { expect, test } from '@playwright/test';
import { LibraryApiClient } from '../clients/LibraryApiClient';
import {
  assertBookMatches,
  assertContentType,
  assertJsonBody,
  assertRequiredFields,
  assertResponseTime,
  assertSchema,
  assertStatusCode,
  attachApiEvidence,
  getMaxResponseMs,
} from '../helpers/assertions';
import { safeCleanupBooks } from '../helpers/cleanup';
import { TestDataFactory } from '../helpers/test-data.factory';
import { errorResponseSchema, getBookSuccessSchema } from '../schemas/library.schemas';

test.describe('GET /GetBook.php — Functional Suite', () => {
  test('API-003 — Consultar libro existente', async ({ request }, testInfo) => {
    const client = new LibraryApiClient(request);
    const book = TestDataFactory.createValidBook('api-003');
    const createdIds = new Set<string>();

    try {
      const createResult = await client.addBook(book.payload);
      await attachApiEvidence(testInfo, 'API-003-setup-addbook', createResult);
      assertStatusCode(createResult, 200, 'API-003 setup');
      const createdId = createResult.body?.ID ?? book.expectedId;
      createdIds.add(createdId);

      const getResult = await client.getBook(createdId);
      await attachApiEvidence(testInfo, 'API-003-getbook-response', getResult);

      assertStatusCode(getResult, 200, 'API-003');
      assertContentType(getResult, 'application/json');
      const body = assertJsonBody(getResult);

      expect(Array.isArray(body), 'Expected GET /GetBook.php response to be a JSON array').toBe(true);
      assertSchema(body, getBookSuccessSchema, 'getBookSuccessSchema');

      const firstItem = body[0];
      assertRequiredFields(firstItem as unknown as Record<string, unknown>, [
        'book_name',
        'isbn',
        'aisle',
        'author',
      ]);
      assertBookMatches(firstItem, book.payload);
      assertResponseTime(getResult, getMaxResponseMs(), 'API-003');
    } finally {
      await safeCleanupBooks(client, createdIds, 'API-003', testInfo);
    }
  });

  test('API-004 — Consultar libro inexistente', async ({ request }, testInfo) => {
    const client = new LibraryApiClient(request);
    const nonExistentId = TestDataFactory.createNonExistentBookId();

    const result = await client.getBook(nonExistentId);
    await attachApiEvidence(testInfo, 'API-004-getbook-not-found', result);

    assertStatusCode(result, 404, 'API-004');

    // Handle both JSON error payloads and empty/plain responses without assuming a single format
    if (result.rawBody.trim().length > 0 && result.body !== null) {
      assertSchema(result.body, errorResponseSchema, 'errorResponseSchema (API-004)');
    } else {
      expect(result.rawBody).toBeDefined();
    }
  });
});
