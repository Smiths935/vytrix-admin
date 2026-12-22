import 'server-only';
import { cookies } from 'next/headers';

export const TOKEN_COOKIE = 'vx_token';
const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:8000';

/** Server-side call to vytrix-api staff routes (`/api/v1/admin/...`) with the staff ID token. */
export async function backendFetch(path: string, init: RequestInit = {}) {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(`${API_BASE_URL}/api/v1/admin/${path.replace(/^\/+/, '')}`, {
    ...init,
    headers,
    cache: 'no-store'
  });
}
