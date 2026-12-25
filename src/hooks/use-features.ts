'use client';
import { useQuery } from '@tanstack/react-query';
import { useCan } from '@/hooks/use-can';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';

export type Feature = 'sanctions' | 'points';

/**
 * `on('sanctions')`: false while the feature is frozen in the settings. Also false for staff who
 * cannot read the settings, since /admin/me/ does not tell which features are on.
 */
export function useFeatures() {
  const can = useCan();
  const { data } = useQuery({
    // Same key as the settings page, so that changing a flag there updates the menu at once.
    queryKey: ['admin', 'settings'],
    enabled: can('setting.manage'),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => unwrap(await api.GET('/api/v1/admin/settings/'))
  });
  return (feature: Feature) =>
    data?.find((s) => s.key === `feature.${feature}_enabled`)?.value === true;
}
