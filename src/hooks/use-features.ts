'use client';
import { useQuery } from '@tanstack/react-query';
import { staffMeQuery } from '@/features/auth/api';

// `lives` is sent by vytrix-api with the routes of `lib/api/upcoming.ts`.
export type Feature = 'sanctions' | 'points' | 'lives';

/** `on('sanctions')`: false while the feature is frozen in the platform settings. */
export function useFeatures() {
  const { data } = useQuery(staffMeQuery);
  // An API older than this screen does not send `features`: everything stays hidden.
  const features: Partial<Record<Feature, boolean>> | undefined = data?.features;
  return (feature: Feature) => features?.[feature] ?? false;
}
