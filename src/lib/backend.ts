import 'server-only';
import { cookies } from 'next/headers';

export const TOKEN_COOKIE = 'vx_token';
const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:8000';

const READ_TIMEOUT_MS = 20_000;
const WRITE_TIMEOUT_MS = 60_000;

/** vytrix-api accepted the connection but did not answer in time. */
export class ApiTimeoutError extends Error {}

/** Sign-in codes sent by e-mail: the only routes used before the staff member is let in. */
const SIGN_IN_ROUTES = [
  'api/v1/auth/email-code/',
  'api/v1/auth/email-code/confirm/',
  'api/v1/auth/password-reset/',
  'api/v1/auth/password-reset/confirm/'
];

export function isAllowed(path: string, method = 'GET') {
  if (path.startsWith('api/v1/admin/')) return true;
  // Public list of the statuses, with the wording and colours chosen by the admins.
  if (method === 'GET' && path === 'api/v1/statuses/') return true;
  return method === 'POST' && SIGN_IN_ROUTES.includes(path);
}

/** Server-side call to the vytrix-api routes the back-office may use, with the staff ID token. */
export async function backendFetch(path: string, init: RequestInit = {}) {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const clean = path.replace(/^\/+/, '');
  if (!isAllowed(clean.split('?')[0], init.method)) throw new Error('Route not allowed');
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
