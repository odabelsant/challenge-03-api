import { expect, TestInfo } from '@playwright/test';
import Ajv from 'ajv';
import { AddBookRequest, ApiCallResult, GetBookItem } from '../clients/LibraryApiClient';

const ajv = new Ajv({ allErrors: true, strict: false });

export function getMaxResponseMs(): number {
  const parsed = Number(process.env.API_MAX_RESPONSE_MS || '500');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 500;
}

export function assertStatusCode<T>(
  result: ApiCallResult<T>,
  expectedStatus: number,
  context?: string
): void {
  const label = context ? `[${context}] ` : '';
  expect(
    result.status,
    `${label}Expected HTTP ${expectedStatus} from ${result.method} ${result.url}, got ${result.status}. Body: ${result.rawBody}`
  ).toBe(expectedStatus);
}

export function assertContentType<T>(result: ApiCallResult<T>, expectedSubstring = 'application/json'): void {
  const contentType = result.headers['content-type'] ?? '';
  expect(
    contentType.toLowerCase(),
    `Expected Content-Type to include "${expectedSubstring}", got "${contentType}"`
  ).toContain(expectedSubstring.toLowerCase());
}

export function assertJsonBody<T>(result: ApiCallResult<T>): T {
  expect(
    result.parseError,
    `Expected valid JSON body from ${result.method} ${result.url}, parse error: ${result.parseError}. Raw: ${result.rawBody}`
  ).toBeUndefined();
  expect(
    result.body,
    `Expected non-null JSON body from ${result.method} ${result.url}, raw: "${result.rawBody}"`
  ).not.toBeNull();
  return result.body as T;
}

export function assertEmptyBody<T>(result: ApiCallResult<T>): void {
  expect(
    result.rawBody.trim(),
    `Expected empty response body from ${result.method} ${result.url}, got: "${result.rawBody}"`
  ).toBe('');
}

export function assertSchema(data: unknown, schema: object, schemaName: string): void {
  const validate = ajv.compile(schema);
  const valid = validate(data);
  expect(
    valid,
    `JSON Schema validation failed for ${schemaName}: ${JSON.stringify(validate.errors, null, 2)}`
  ).toBe(true);
}

export function assertRequiredFields(obj: Record<string, unknown>, fields: string[]): void {
  for (const field of fields) {
    expect(obj, `Missing required field "${field}"`).toHaveProperty(field);
    expect(obj[field], `Field "${field}" should not be undefined or null`).not.toBeUndefined();
    expect(obj[field], `Field "${field}" should not be null`).not.toBeNull();
  }
}

export function assertResponseTime<T>(
  result: ApiCallResult<T>,
  maxMs: number = getMaxResponseMs(),
  context?: string
): void {
  const label = context ? `[${context}] ` : '';
  expect(
    result.durationMs,
    `${label}Response time ${result.durationMs}ms exceeded SLA limit of ${maxMs}ms for ${result.method} ${result.url}`
  ).toBeLessThan(maxMs);
}

export function assertBookMatches(actual: GetBookItem, expected: AddBookRequest): void {
  expect(typeof actual.book_name).toBe('string');
  expect(typeof actual.isbn).toBe('string');
  expect(typeof actual.aisle).toBe('string');
  expect(typeof actual.author).toBe('string');

  expect(actual.book_name).toBe(expected.name);
  expect(actual.isbn).toBe(expected.isbn);
  expect(actual.aisle).toBe(expected.aisle);
  expect(actual.author).toBe(expected.author);
}

export async function attachApiEvidence<T>(
  testInfo: TestInfo,
  label: string,
  result: ApiCallResult<T>
): Promise<void> {
  await testInfo.attach(label, {
    body: JSON.stringify(
      {
        method: result.method,
        url: result.url,
        status: result.status,
        durationMs: result.durationMs,
        contentType: result.headers['content-type'] ?? null,
        body: result.body ?? result.rawBody,
      },
      null,
      2
    ),
    contentType: 'application/json',
  });
}
