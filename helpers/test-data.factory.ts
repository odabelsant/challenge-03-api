import crypto from 'crypto';
import { AddBookRequest } from '../clients/LibraryApiClient';

export interface GeneratedBookData {
  payload: AddBookRequest;
  expectedId: string;
  tag: string;
}

let sequenceCounter = 0;

function nextUniqueDigits(length: number): string {
  sequenceCounter = (sequenceCounter + 1) % 1000;
  const timestampPart = Date.now().toString().slice(-6);
  const seqPart = sequenceCounter.toString().padStart(3, '0');
  const randomPart = crypto.randomInt(100, 999).toString();
  const combined = `${timestampPart}${seqPart}${randomPart}`;
  return combined.slice(0, length);
}

/**
 * Generates unique, collision-resistant, traceable book payloads.
 */
export class TestDataFactory {
  static createValidBook(scenarioTag = 'qa'): GeneratedBookData {
    const uniqueSuffix = nextUniqueDigits(8);
    const isbn = `978${uniqueSuffix.slice(0, 6)}`;
    const aisle = `${uniqueSuffix.slice(4)}${crypto.randomInt(10, 99)}`;
    const expectedId = `${isbn}${aisle}`;

    const payload: AddBookRequest = {
      name: `Clean API Automation [${scenarioTag}-${uniqueSuffix}]`,
      isbn,
      aisle,
      author: `QA Architect ${scenarioTag}`,
    };

    return {
      payload,
      expectedId,
      tag: `${scenarioTag}-${uniqueSuffix}`,
    };
  }

  static createBookWithAlphabeticAisle(scenarioTag = 'invalid-aisle'): GeneratedBookData {
    const uniqueSuffix = nextUniqueDigits(6);
    const isbn = `979${uniqueSuffix}`;
    const aisle = `ABC${crypto.randomInt(10, 99)}`;
    const expectedId = `${isbn}${aisle}`;

    const payload: AddBookRequest = {
      name: `Invalid Aisle Book [${scenarioTag}-${uniqueSuffix}]`,
      isbn,
      aisle,
      author: `QA Architect ${scenarioTag}`,
    };

    return {
      payload,
      expectedId,
      tag: `${scenarioTag}-${uniqueSuffix}`,
    };
  }

  static createNonExistentBookId(): string {
    return `999999${nextUniqueDigits(9)}`;
  }
}
