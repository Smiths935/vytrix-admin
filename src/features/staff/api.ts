import { api } from '@/lib/api/client';
import { unwrap, type ListQuery } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

export type Member = components['schemas']['StaffMember'];
export type Role = components['schemas']['Role'];
export type Permission = components['schemas']['Permission'];

export const STAFF_KEY = ['admin', 'staff'] as const;
export const ROLES_KEY = ['admin', 'roles'] as const;

export async function fetchRoles(query: ListQuery) {
  return unwrap(await api.GET('/api/v1/admin/roles/', { params: { query } }));
}

/** Every role, for the select of the team dialogs. */
export const allRolesQuery = {
  queryKey: [...ROLES_KEY, 'all'],
  queryFn: async () => (await fetchRoles({ page: 1, page_size: 100 })).results
};

export const permissionsQuery = {
  queryKey: ['admin', 'permissions'],
  queryFn: async () => unwrap(await api.GET('/api/v1/admin/permissions/')),
  staleTime: Infinity
};
