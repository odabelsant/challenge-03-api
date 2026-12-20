import { expect, test } from '@playwright/test';
import { LibraryApiClient } from '../clients/LibraryApiClient';
import {
  assertBookMatches,
  assertContentType,
  assertJsonBody,
  assertSchema,
  assertStatusCode,
  attachApiEvidence,
} from '../helpers/assertions';
import { safeCleanupBooks } from '../helpers/cleanup';
import { TestDataFactory } from '../helpers/test-data.factory';
import {
  deleteBookSuccessSchema,
  errorResponseSchema,
  getBookSuccessSchema,
} from '../schemas/library.schemas';

test.describe('POST /DeleteBook.php — Functional Suite', () => {
  test('API-005 — Eliminar libro existente', async ({ request }, testInfo) => {
    const client = new LibraryApiClient(request);
    const book = TestDataFactory.createValidBook('api-005');
    const createdIds = new Set<string>();

    try {
      const createResult = await client.addBook(book.payload);
      await attachApiEvidence(testInfo, 'API-005-setup-addbook', createResult);
      assertStatusCode(createResult, 200, 'API-005 setup');
      const createdId = createResult.body?.ID ?? book.expectedId;
      createdIds.add(createdId);

      const deleteResult = await client.deleteBook({ ID: createdId });
      await attachApiEvidence(testInfo, 'API-005-deletebook-response', deleteResult);

      assertStatusCode(deleteResult, 200, 'API-005');
      assertContentType(deleteResult, 'application/json');
      const body = assertJsonBody(deleteResult);
      assertSchema(body, deleteBookSuccessSchema, 'deleteBookSuccessSchema');

      createdIds.delete(createdId);

      // Confirm deletion via GetBook
      const verifyResult = await client.getBook(createdId);
      await attachApiEvidence(testInfo, 'API-005-verify-deleted-getbook', verifyResult);
      assertStatusCode(verifyResult, 404, 'API-005 verify deletion');
    } finally {
      await safeCleanupBooks(client, createdIds, 'API-005', testInfo);
    }
  });

  test('API-006 — Eliminar libro inexistente', async ({ request }, testInfo) => {
    const client = new LibraryApiClient(request);
    const controlBook = TestDataFactory.createValidBook('api-006-control');
    const nonExistentId = TestDataFactory.createNonExistentBookId();
    const createdIds = new Set<string>();

    try {
      // Create a control book to confirm deleting a non-existent ID does not affect other resources
      const setupResult = await client.addBook(controlBook.payload);
      await attachApiEvidence(testInfo, 'API-006-setup-control-book', setupResult);
      assertStatusCode(setupResult, 200, 'API-006 setup control book');
      const controlId = setupResult.body?.ID ?? controlBook.expectedId;
      createdIds.add(controlId);

      const result = await client.deleteBook({ ID: nonExistentId });
      await attachApiEvidence(testInfo, 'API-006-deletebook-not-found', result);

      assertStatusCode(result, 404, 'API-006');
      if (result.rawBody.trim().length > 0 && result.body !== null) {
        assertSchema(result.body, errorResponseSchema, 'errorResponseSchema (API-006)');
      } else {
        expect(result.rawBody).toBeDefined();
      }

      // Verify control book remains intact
      const controlCheck = await client.getBook(controlId);
      await attachApiEvidence(testInfo, 'API-006-verify-control-intact', controlCheck);
      assertStatusCode(controlCheck, 200, 'API-006 control book intact');
      const controlBody = assertJsonBody(controlCheck);
      assertSchema(controlBody, getBookSuccessSchema, 'getBookSuccessSchema (API-006 control)');
      assertBookMatches(controlBody[0], controlBook.payload);
    } finally {
      await safeCleanupBooks(client, createdIds, 'API-006', testInfo);
    }
  });
});
