'use client';
import { useQuery } from '@tanstack/react-query';
import { staffMeQuery } from '@/features/auth/api';
import type { components } from '@/lib/api/schema';

export type Feature = keyof components['schemas']['Features'];

/** `on('sanctions')`: false while the feature is frozen in the platform settings. */
export function useFeatures() {
  const { data } = useQuery(staffMeQuery);
  // An API older than this screen does not send `features`: everything stays hidden.
  return (feature: Feature) => data?.features?.[feature] ?? false;
}
