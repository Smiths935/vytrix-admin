'use client';
import { useTranslations } from 'next-intl';

/** Translates a nav title key (see messages/*.json "nav"); falls back to the raw text. */
export function useNavTitle() {
  const t = useTranslations('nav');
  return (key: string) => (t.has(key) ? t(key) : key);
}
