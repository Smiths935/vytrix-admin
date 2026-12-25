'use client';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { statusesQuery } from '@/features/statuses/api';

/**
 * `status('order', 'shipped')`: label in the staff member's language, and colour if an admin set
 * one. The wording set by an admin wins over the one shipped with the back-office.
 */
export function useStatus() {
  const t = useTranslations('status');
  const locale = useLocale();
  const { data } = useQuery(statusesQuery);
  return (resource: string | undefined, code: string) => {
    const row = data?.find((r) => r.resource === resource)?.statuses.find((s) => s.code === code);
    // Both labels are required to customise a status: no English label means untouched.
    const custom = row?.label_en ? (locale === 'en' ? row.label_en : row.label_fr) : '';
    // A few codes mean something else for some records: those have their own wording.
    const key = resource && t.has(`${resource}_${code}`) ? `${resource}_${code}` : code;
    return {
      label: custom || (t.has(key) ? t(key) : row?.label_fr || code),
      color: row?.color ?? ''
    };
  };
}

/** Options of a status filter. */
export function useStatusOptions(resource: string, codes: readonly string[]) {
  const status = useStatus();
  return codes.map((value) => ({ value, label: status(resource, value).label }));
}
