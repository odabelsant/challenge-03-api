import { APIRequestContext, APIResponse } from '@playwright/test';

export interface AddBookRequest {
  name: string;
  isbn: string;
  aisle: string;
  author: string;
}

export interface AddBookResponse {
  Msg: string;
  ID: string;
}

export interface GetBookItem {
  book_name: string;
  isbn: string;
  aisle: string;
  author: string;
}

export interface DeleteBookRequest {
  ID: string;
}

export interface DeleteBookResponse {
  msg?: string;
  Msg?: string;
}

export interface ApiCallResult<T> {
  method: 'GET' | 'POST';
  url: string;
  status: number;
  headers: Record<string, string>;
  rawBody: string;
  body: T | null;
  parseError?: string;
  durationMs: number;
}

/**
 * Encapsulates HTTP communication with the Rahul Shetty Library API.
 * Centralizes endpoint URLs, timing measurement, and safe JSON parsing
 * without embedding test assertions.
 */
export class LibraryApiClient {
  private readonly baseUrl: string;

  constructor(
    private readonly request: APIRequestContext,
    baseUrl: string = process.env.API_BASE_URL || 'https://rahulshettyacademy.com/Library'
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async addBook(payload: AddBookRequest): Promise<ApiCallResult<AddBookResponse>> {
    const url = `${this.baseUrl}/Addbook.php`;
    const start = performance.now();
    const response = await this.request.post(url, { data: payload });
    const durationMs = Math.round((performance.now() - start) * 100) / 100;

    return this.buildResult<AddBookResponse>('POST', url, response, durationMs);
  }

  async getBook(id: string): Promise<ApiCallResult<GetBookItem[]>> {
    const url = `${this.baseUrl}/GetBook.php`;
    const start = performance.now();
    const response = await this.request.get(url, { params: { ID: id } });
    const durationMs = Math.round((performance.now() - start) * 100) / 100;

    return this.buildResult<GetBookItem[]>('GET', `${url}?ID=${encodeURIComponent(id)}`, response, durationMs);
  }

  async deleteBook(payload: DeleteBookRequest): Promise<ApiCallResult<DeleteBookResponse>> {
    const url = `${this.baseUrl}/DeleteBook.php`;
    const start = performance.now();
    const response = await this.request.post(url, { data: payload });
    const durationMs = Math.round((performance.now() - start) * 100) / 100;

    return this.buildResult<DeleteBookResponse>('POST', url, response, durationMs);
  }

  private async buildResult<T>(
    method: 'GET' | 'POST',
    url: string,
    response: APIResponse,
    durationMs: number
  ): Promise<ApiCallResult<T>> {
    const rawBody = await response.text();
    let body: T | null = null;
    let parseError: string | undefined;

    if (rawBody.trim().length > 0) {
      try {
        body = JSON.parse(rawBody) as T;
      } catch (err) {
        parseError = err instanceof Error ? err.message : String(err);
      }
    }

    return {
      method,
      url,
      status: response.status(),
      headers: response.headers(),
      rawBody,
      body,
      parseError,
      durationMs,
    };
  }
}
