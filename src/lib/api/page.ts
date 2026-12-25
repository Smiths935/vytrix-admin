interface Result<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Message written by vytrix-api for the staff member, when there is one. */
    readonly detail?: string,
    /** Stable key of the error, when the screen must do more than show the message. */
    readonly code?: string,
    /** Seconds to wait before trying again (429). */
    readonly retryAfter?: number
  ) {
    super(detail ?? `API error ${status}`);
  }
}

function firstMessage(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return firstMessage(value[0]);
  if (value && typeof value === 'object') {
    const body = value as Record<string, unknown>;
    return firstMessage(body.detail ?? Object.values(body)[0]);
  }
  return undefined;
}

/** Returns the data of an openapi-fetch result, or throws an ApiError carrying the API message. */
export function unwrap<T>(res: Result<T>): T {
  if (!res.response.ok) {
    const body = (res.error ?? {}) as { code?: unknown; retry_after?: unknown };
    throw new ApiError(
      res.response.status,
      firstMessage(res.error),
      typeof body.code === 'string' ? body.code : undefined,
      typeof body.retry_after === 'number' ? body.retry_after : undefined
    );
  }
  return res.data as T;
}

export type ListQuery = Record<string, string | number> & { page: number; page_size: number };

/** Every row of a list, page after page: for the selects and the name lookups. */
export async function fetchAll<T>(
  fetchPage: (query: ListQuery) => Promise<{ count: number; results: T[] }>
) {
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const { results, count } = await fetchPage({ page, page_size: 100 });
    all.push(...results);
    if (results.length === 0 || all.length >= count) return all;
  }
}
