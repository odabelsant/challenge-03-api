import { LibraryApiClient } from '../clients/LibraryApiClient';

/**
 * Safely deletes any remaining book IDs in a finally block.
 * Logs cleanup failures independently so they never mask the primary test failure.
 */
export async function safeCleanupBooks(
  client: LibraryApiClient,
  bookIds: Iterable<string>,
  testId: string
): Promise<void> {
  for (const id of bookIds) {
    try {
      const cleanupResult = await client.deleteBook({ ID: id });
      if (cleanupResult.status !== 200 && cleanupResult.status !== 404) {
        console.warn(
          `[${testId}] Cleanup warning for ID="${id}": unexpected status ${cleanupResult.status}, body="${cleanupResult.rawBody}"`
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[${testId}] Cleanup transport error for ID="${id}": ${message}`);
    }
  }
}
