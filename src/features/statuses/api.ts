import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';

/** Every status of the API, with the wording and colour chosen by the admins. */
export const statusesQuery = {
  queryKey: ['admin', 'statuses'] as const,
  staleTime: 5 * 60 * 1000,
  queryFn: async () => unwrap(await api.GET('/api/v1/statuses/'))
};
