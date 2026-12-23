import { api } from '@/lib/api/client';

export const staffMeQuery = {
  queryKey: ['staff', 'me'] as const,
  queryFn: async () => {
    const { data, error } = await api.GET('/api/v1/admin/me/');
    if (error || !data) throw new Error('not staff');
    return data;
  },
  staleTime: 5 * 60 * 1000,
  retry: false
};
