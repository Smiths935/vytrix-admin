import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { DEFAULT_LOCALE, isLocale } from './config';

export default getRequestConfig(async () => {
  const store = await cookies();
  const value = store.get('locale')?.value;
  const locale = isLocale(value) ? value : DEFAULT_LOCALE;
  return {
    locale,
    timeZone: 'Africa/Douala',
    messages: (await import(`../../messages/${locale}.json`)).default
  };
});
