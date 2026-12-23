'use client';
import { useQuery } from '@tanstack/react-query';
import { staffMeQuery } from '@/features/auth/api';

/** `can('kyc.review')`: hides actions the role lacks. Django stays the real guard. */
export function useCan() {
  const { data } = useQuery(staffMeQuery);
  return (code: string) => data?.permissions.includes(code) ?? false;
}
