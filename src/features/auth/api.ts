import { apiClient } from '@/lib/api-client';

export interface StaffMe {
  email: string;
  role: string;
  permissions: string[];
}

export const staffMeQuery = {
  queryKey: ['staff', 'me'] as const,
  queryFn: () => apiClient<StaffMe>('/backend/me/'),
  staleTime: 5 * 60 * 1000,
  retry: false
};
