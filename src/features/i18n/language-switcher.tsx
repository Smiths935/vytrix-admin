'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { LOCALES } from '@/i18n/config';
import { setLocale } from './actions';

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations('common');
  const router = useRouter();
  const [pending, start] = useTransition();
  const next = LOCALES.find((l) => l !== locale) ?? 'fr';
  return (
    <Button
      variant='ghost'
      size='sm'
      disabled={pending}
      aria-label={t('language')}
      onClick={() =>
        start(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
    >
      {next.toUpperCase()}
    </Button>
  );
}
