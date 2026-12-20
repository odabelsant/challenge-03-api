import { expect, test } from '@playwright/test';
import { LibraryApiClient } from '../clients/LibraryApiClient';
import {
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
import { addBookSuccessSchema } from '../schemas/library.schemas';

test.describe('POST /Addbook.php — Functional Suite', () => {
  test('API-001 — Crear libro válido', async ({ request }, testInfo) => {
    const client = new LibraryApiClient(request);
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
      expect(body.ID).toBe(book.expectedId);

      assertResponseTime(result, getMaxResponseMs(), 'API-001');
    } finally {
      await safeCleanupBooks(client, createdIds, 'API-001');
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
    } finally {
      await safeCleanupBooks(client, createdIds, 'API-002');
    }
  });
});
