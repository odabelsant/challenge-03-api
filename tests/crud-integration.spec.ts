import { expect, test } from '@playwright/test';
import { LibraryApiClient } from '../clients/LibraryApiClient';
import {
  assertBookMatches,
  assertContentType,
  assertJsonBody,
  assertRequiredFields,
  assertSchema,
  assertStatusCode,
  attachApiEvidence,
} from '../helpers/assertions';
import { safeCleanupBooks } from '../helpers/cleanup';
import { GeneratedBookData, TestDataFactory } from '../helpers/test-data.factory';
import {
  addBookSuccessSchema,
  deleteBookSuccessSchema,
  getBookSuccessSchema,
} from '../schemas/library.schemas';

test.describe('CRUD Integration Suite', () => {
  test('API-007 — Crear, consultar y eliminar dos libros', async ({ request }, testInfo) => {
    const client = new LibraryApiClient(request);
    const pendingCleanupIds = new Set<string>();

    let book1!: GeneratedBookData;
    let book2!: GeneratedBookData;
    let book1Id = '';
    let book2Id = '';

    try {
      await test.step('1. Generar datos únicos para el primer libro', async () => {
        book1 = TestDataFactory.createValidBook('api-007-book1');
        expect(book1.payload.aisle).toMatch(/^[0-9]+$/);
      });

      await test.step('2-3. Crear el primer libro y validar status, estructura e ID', async () => {
        const res = await client.addBook(book1.payload);
        await attachApiEvidence(testInfo, 'API-007-create-book1', res);
        if (res.status === 200) {
          pendingCleanupIds.add(res.body?.ID ?? book1.expectedId);
        }
        assertStatusCode(res, 200, 'Step 2-3: Create Book 1');
        assertContentType(res, 'application/json');
        const body = assertJsonBody(res);
        assertSchema(body, addBookSuccessSchema, 'addBookSuccessSchema (Book 1)');
        expect(body.ID).toBe(book1.expectedId);
        book1Id = body.ID;
      });

      await test.step('4. Generar datos únicos para el segundo libro', async () => {
        book2 = TestDataFactory.createValidBook('api-007-book2');
        expect(book2.expectedId).not.toBe(book1.expectedId);
      });

      await test.step('5-6. Crear el segundo libro y validar su respuesta', async () => {
        const res = await client.addBook(book2.payload);
        await attachApiEvidence(testInfo, 'API-007-create-book2', res);
        if (res.status === 200) {
          pendingCleanupIds.add(res.body?.ID ?? book2.expectedId);
        }
        assertStatusCode(res, 200, 'Step 5-6: Create Book 2');
        assertContentType(res, 'application/json');
        const body = assertJsonBody(res);
        assertSchema(body, addBookSuccessSchema, 'addBookSuccessSchema (Book 2)');
        expect(body.ID).toBe(book2.expectedId);
        book2Id = body.ID;
      });

      await test.step('7-8. Consultar el primer libro y validar sus datos', async () => {
        const res = await client.getBook(book1Id);
        await attachApiEvidence(testInfo, 'API-007-get-book1', res);
        assertStatusCode(res, 200, 'Step 7-8: Get Book 1');
        const body = assertJsonBody(res);
        assertSchema(body, getBookSuccessSchema, 'getBookSuccessSchema (Book 1)');
        assertRequiredFields(body[0] as unknown as Record<string, unknown>, [
          'book_name',
          'isbn',
          'aisle',
          'author',
        ]);
        assertBookMatches(body[0], book1.payload);
      });

      await test.step('9-10. Consultar el segundo libro y validar sus datos', async () => {
        const res = await client.getBook(book2Id);
        await attachApiEvidence(testInfo, 'API-007-get-book2', res);
        assertStatusCode(res, 200, 'Step 9-10: Get Book 2');
        const body = assertJsonBody(res);
        assertSchema(body, getBookSuccessSchema, 'getBookSuccessSchema (Book 2)');
        assertRequiredFields(body[0] as unknown as Record<string, unknown>, [
          'book_name',
          'isbn',
          'aisle',
          'author',
        ]);
        assertBookMatches(body[0], book2.payload);
      });

      await test.step('11-12. Eliminar el primer libro y confirmar que el segundo sigue existiendo', async () => {
        const res = await client.deleteBook({ ID: book1Id });
        await attachApiEvidence(testInfo, 'API-007-delete-book1', res);
        assertStatusCode(res, 200, 'Step 11-12: Delete Book 1');
        const body = assertJsonBody(res);
        assertSchema(body, deleteBookSuccessSchema, 'deleteBookSuccessSchema (Book 1)');
        pendingCleanupIds.delete(book1Id);

        const checkBook2 = await client.getBook(book2Id);
        await attachApiEvidence(testInfo, 'API-007-verify-book2-still-exists', checkBook2);
        assertStatusCode(checkBook2, 200, 'Step 11-12: Verify Book 2 Still Exists');
        const book2Body = assertJsonBody(checkBook2);
        assertBookMatches(book2Body[0], book2.payload);
      });

      await test.step('13-14. Eliminar el segundo libro y confirmar eliminación', async () => {
        const res = await client.deleteBook({ ID: book2Id });
        await attachApiEvidence(testInfo, 'API-007-delete-book2', res);
        assertStatusCode(res, 200, 'Step 13-14: Delete Book 2');
        const body = assertJsonBody(res);
        assertSchema(body, deleteBookSuccessSchema, 'deleteBookSuccessSchema (Book 2)');
        pendingCleanupIds.delete(book2Id);
      });

      await test.step('15-16. Consultar nuevamente el primer ID y validar 404', async () => {
        const res = await client.getBook(book1Id);
        await attachApiEvidence(testInfo, 'API-007-verify-deleted-book1', res);
        assertStatusCode(res, 404, 'Step 15-16: Verify Book 1 Deleted');
      });

      await test.step('17-18. Consultar nuevamente el segundo ID y validar 404', async () => {
        const res = await client.getBook(book2Id);
        await attachApiEvidence(testInfo, 'API-007-verify-deleted-book2', res);
        assertStatusCode(res, 404, 'Step 17-18: Verify Book 2 Deleted');
      });
    } finally {
      await safeCleanupBooks(client, pendingCleanupIds, 'API-007', testInfo);
    }
  });
});
