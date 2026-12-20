import { expect, test } from '../fixtures/api.fixture';
import { LibraryApiClient } from '../clients/LibraryApiClient';
import {
  assertBookMatches,
  assertContentType,
  assertEmptyBody,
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
import { addBookSuccessSchema, getBookSuccessSchema } from '../schemas/library.schemas';

test.describe('POST /Addbook.php — Functional Suite', () => {
  test('API-001 — Crear libro válido', async ({ warmApiRequest }, testInfo) => {
    const client = new LibraryApiClient(warmApiRequest);
    const book = TestDataFactory.createValidBook('api-001');
    const createdIds = new Set<string>();

    try {
      const result = await client.addBook(book.payload);
      await attachApiEvidence(testInfo, 'API-001-addbook-response', result);

      if (result.status === 200) {
        createdIds.add(result.body?.ID ?? book.expectedId);
      }

      assertStatusCode(result, 200, 'API-001');
      assertContentType(result, 'application/json');
      const body = assertJsonBody(result);

      assertRequiredFields(body as unknown as Record<string, unknown>, ['Msg', 'ID']);
      assertSchema(body, addBookSuccessSchema, 'addBookSuccessSchema');

      expect(typeof body.Msg).toBe('string');
      expect(typeof body.ID).toBe('string');
      expect(body.Msg.toLowerCase()).toContain('successfully added');
      expect(body.ID).toBe(book.expectedId);

      // Verify persistence via GET before SLA check so existence is always evidenced
      const getResult = await client.getBook(body.ID);
      await attachApiEvidence(testInfo, 'API-001-verify-getbook', getResult);
      assertStatusCode(getResult, 200, 'API-001 verify persistence');
      const getBody = assertJsonBody(getResult);
      assertSchema(getBody, getBookSuccessSchema, 'getBookSuccessSchema (API-001)');
      assertBookMatches(getBody[0], book.payload);

      assertResponseTime(result, getMaxResponseMs(), 'API-001');
    } finally {
      await safeCleanupBooks(client, createdIds, 'API-001', testInfo);
    }
  });

  test('API-002 — Crear libro con aisle alfabético', async ({ request }, testInfo) => {
    const client = new LibraryApiClient(request);
    const invalidBook = TestDataFactory.createBookWithAlphabeticAisle('api-002');
    const createdIds = new Set<string>();

    try {
      const result = await client.addBook(invalidBook.payload);
      await attachApiEvidence(testInfo, 'API-002-addbook-invalid-aisle', result);

      if (result.status === 200) {
        createdIds.add(result.body?.ID ?? invalidBook.expectedId);
      }

      assertStatusCode(result, 500, 'API-002');
      assertEmptyBody(result);
      expect(result.body).toBeNull();

      // Confirm no book was persisted despite server error
      const verifyResult = await client.getBook(invalidBook.expectedId);
      await attachApiEvidence(testInfo, 'API-002-verify-not-created', verifyResult);
      assertStatusCode(verifyResult, 404, 'API-002 verify not created');
    } finally {
      await safeCleanupBooks(client, createdIds, 'API-002', testInfo);
    }
  });
});
