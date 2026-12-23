/** Normalises an openapi-fetch result of a paginated list; throws on error for React Query. */
export function unwrapPage<T>(res: { data?: { count: number; results: T[] }; error?: unknown }) {
  if (res.error || !res.data) throw new Error('request failed');
  return res.data;
}
