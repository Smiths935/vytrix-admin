'use server';
import { cookies } from 'next/headers';
import { isLocale } from '@/i18n/config';

export async function setLocale(value: string) {
  if (!isLocale(value)) return;
  (await cookies()).set('locale', value, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax'
  });
}
