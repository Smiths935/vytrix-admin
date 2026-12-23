import createClient from 'openapi-fetch';
import type { paths } from './schema';

/** Typed vytrix-api client (browser). Calls go through the same-origin proxy that adds the token. */
export const api = createClient<paths>({ baseUrl: '/api/backend' });
