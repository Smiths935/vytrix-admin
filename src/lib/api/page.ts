interface Result<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Message written by vytrix-api for the staff member, when there is one. */
    readonly detail?: string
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
  if (!res.response.ok) throw new ApiError(res.response.status, firstMessage(res.error));
  return res.data as T;
}

export type ListQuery = Record<string, string | number> & { page: number; page_size: number };
