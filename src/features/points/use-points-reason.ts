'use client';
import { useTranslations } from 'next-intl';

/** Readable cause of a points movement; an unknown code is shown as it is. */
export function usePointsReason() {
  const t = useTranslations('points');
  return (code: string) => (t.has(`reasons.${code}`) ? t(`reasons.${code}`) : code);
}
