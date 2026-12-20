import { TestInfo } from '@playwright/test';
import { LibraryApiClient } from '../clients/LibraryApiClient';

export interface CleanupFailure {
  id: string;
  reason: string;
}

export interface CleanupReport {
  attempted: number;
  failed: CleanupFailure[];
}

/**
 * Safely deletes any remaining book IDs in a finally block.
 * Logs cleanup failures independently and attaches them to the Playwright report
 * so leaked test data is never silently ignored, without masking a primary test failure.
 */
export async function safeCleanupBooks(
  client: LibraryApiClient,
  bookIds: Iterable<string>,
  testId: string,
  testInfo?: TestInfo
): Promise<CleanupReport> {
  const ids = Array.from(bookIds);
  const failed: CleanupFailure[] = [];

  for (const id of ids) {
    try {
      const cleanupResult = await client.deleteBook({ ID: id });
      if (cleanupResult.status !== 200 && cleanupResult.status !== 404) {
        const reason = `unexpected status ${cleanupResult.status}, body="${cleanupResult.rawBody}"`;
        failed.push({ id, reason });
        console.warn(`[${testId}] Cleanup warning for ID="${id}": ${reason}`);
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      failed.push({ id, reason });
      console.warn(`[${testId}] Cleanup transport error for ID="${id}": ${reason}`);
    }
  }

  if (failed.length > 0 && testInfo) {
    await testInfo.attach(`${testId}-cleanup-failures`, {
      body: JSON.stringify(failed, null, 2),
      contentType: 'application/json',
    });
  }

  return { attempted: ids.length, failed };
}
