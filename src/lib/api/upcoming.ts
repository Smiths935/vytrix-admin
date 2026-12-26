import createClient from 'openapi-fetch';
import type { components } from './schema';

/**
 * Sanctions, loyalty points and lives: routes written on the vytrix-api branch
 * `fonctions-suspendues`, absent from the generated schema until it is merged.
 * Then: run `pnpm api:gen`, use `api` and the generated types, and delete this file.
 */
type S = components['schemas'];

export type Sanction = S['StaffSanction'] & { comment?: string; automatic?: boolean };
export type SanctionInput = S['SanctionInputRequest'] & {
  /** Left out: the automatic rule chooses. */
  type?: 'warning' | 'suspension';
  comment?: string;
};

export type Live = Omit<S['Live'], 'provider_stream_id'> & {
  started_at: string | null;
  viewers: number;
  peak_viewers: number;
  pinned_product: S['ProductLink'] | null;
};
export interface LiveMessage {
  id: string;
  author_name: string;
  is_seller: boolean;
  body: string;
  created_at: string;
}

export interface PointsSummary {
  outstanding_points: number;
  holders: number;
  /** Length of the period covered by `movements`. */
  days: number;
  movements: { reason: string; points: number; count: number }[];
}
export interface UserPoints {
  balance: number;
  last_movements: { id: string; reason: string; delta: number; created_at: string }[];
}

type Ok<T> = { 200: { headers: Record<string, unknown>; content: { 'application/json': T } } };
type NoContent = { 204: { headers: Record<string, unknown>; content?: never } };
type Query = { query?: Record<string, string | number> };
type Id = { path: { id: string } };
type Body<T> = { content: { 'application/json': T } };
type Page<T> = { count: number; results: T[] };

interface UpcomingPaths {
  '/api/v1/admin/sanctions/': {
    get: { parameters: Query; responses: Ok<Page<Sanction>> };
    post: { requestBody: Body<SanctionInput>; responses: Ok<Sanction> };
  };
  '/api/v1/admin/sanctions/{id}/revoke/': {
    post: { parameters: Id; requestBody: Body<{ reason: string }>; responses: Ok<Sanction> };
  };
  '/api/v1/admin/points/': { get: { responses: Ok<PointsSummary> } };
  '/api/v1/admin/users/{id}/points/': { get: { parameters: Id; responses: Ok<UserPoints> } };
  '/api/v1/admin/lives/': { get: { parameters: Query; responses: Ok<Page<Live>> } };
  '/api/v1/admin/lives/{id}/stop/': {
    post: { parameters: Id; requestBody: Body<{ reason: string }>; responses: Ok<Live> };
  };
  '/api/v1/admin/live-messages/': {
    get: { parameters: Query; responses: Ok<Page<LiveMessage>> };
  };
  '/api/v1/admin/live-messages/{id}/': {
    delete: { parameters: Id; responses: NoContent };
  };
}

export const upcomingApi = createClient<UpcomingPaths>({ baseUrl: '/api/backend' });
