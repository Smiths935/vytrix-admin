import 'server-only';
import { cookies } from 'next/headers';

export const TOKEN_COOKIE = 'vx_token';
const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:8000';

const READ_TIMEOUT_MS = 20_000;
const WRITE_TIMEOUT_MS = 60_000;

/** vytrix-api accepted the connection but did not answer in time. */
export class ApiTimeoutError extends Error {}

/** Server-side call to vytrix-api staff routes (`api/v1/admin/...`) with the staff ID token. */
export async function backendFetch(path: string, init: RequestInit = {}) {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const clean = path.replace(/^\/+/, '');
  if (!clean.startsWith('api/v1/admin/')) throw new Error('Only staff routes are allowed');
  const isRead = ['GET', 'HEAD'].includes(init.method ?? 'GET');
  // Limits the wait for an answer, not the download that follows it (identity documents).
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new ApiTimeoutError()),
    isRead ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS
  );
  try {
    return await fetch(`${API_BASE_URL}/${clean}`, {
      ...init,
      headers,
      cache: 'no-store',
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}
