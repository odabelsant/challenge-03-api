import crypto from 'crypto';
import { AddBookRequest } from '../clients/LibraryApiClient';

export interface GeneratedBookData {
  payload: AddBookRequest;
  expectedId: string;
  tag: string;
}

let sequenceCounter = 0;

/**
 * Builds a collision-resistant numeric token combining:
 * - last 4 digits of epoch ms
 * - 2 digits of process PID (isolates parallel Playwright workers)
 * - 3 digits of monotonic sequence
 * - 3 digits of cryptographic randomness
 * Total = 12 unique digits (no truncation of worker/random entropy).
 */
function nextUniqueToken(): string {
  sequenceCounter = (sequenceCounter + 1) % 1000;
  const timePart = Date.now().toString().slice(-4);
  const pidPart = (process.pid % 100).toString().padStart(2, '0');
  const seqPart = sequenceCounter.toString().padStart(3, '0');
  const randPart = crypto.randomInt(100, 999).toString();
  return `${timePart}${pidPart}${seqPart}${randPart}`;
}

/**
 * Generates unique, collision-resistant, traceable book payloads.
 */
export class TestDataFactory {
  static createValidBook(scenarioTag = 'qa'): GeneratedBookData {
    const token = nextUniqueToken();
    const isbn = `978${token.slice(0, 6)}`;
    // Ensure aisle never starts with '0' because the backend stores aisle numerically and strips leading zeros
    const nonZeroLead = crypto.randomInt(1, 9).toString();
    const aisle = `${nonZeroLead}${token.slice(6)}`;
    const expectedId = `${isbn}${aisle}`;

    const payload: AddBookRequest = {
      name: `Clean API Automation [${scenarioTag}-${token}]`,
      isbn,
      aisle,
      author: `QA Architect ${scenarioTag}`,
    };

    return {
      payload,
      expectedId,
      tag: `${scenarioTag}-${token}`,
    };
  }

  static createBookWithAlphabeticAisle(scenarioTag = 'invalid-aisle'): GeneratedBookData {
    const token = nextUniqueToken();
    const isbn = `979${token.slice(0, 6)}`;
    const aisle = `ABC${token.slice(6, 9)}`;
    const expectedId = `${isbn}${aisle}`;

    const payload: AddBookRequest = {
      name: `Invalid Aisle Book [${scenarioTag}-${token}]`,
      isbn,
      aisle,
      author: `QA Architect ${scenarioTag}`,
    };

    return {
      payload,
      expectedId,
      tag: `${scenarioTag}-${token}`,
    };
  }

  static createNonExistentBookId(): string {
    return `999999${nextUniqueToken()}`;
  }
}
