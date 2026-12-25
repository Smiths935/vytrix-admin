import { queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

export type Email = components['schemas']['EmailKind'];
export type Lang = 'fr' | 'en';
export type Texts = Pick<Email, 'title_fr' | 'body_fr' | 'title_en' | 'body_en'>;

export const EMAILS_KEY = ['admin', 'emails'] as const;

export const emailsQuery = queryOptions({
  queryKey: EMAILS_KEY,
  queryFn: async () => unwrap(await api.GET('/api/v1/admin/emails/'))
});

/** Exact rendering of texts that are not saved yet, with example values. */
export const previewQuery = (code: string, lang: Lang, texts: Texts) =>
  queryOptions({
    queryKey: [...EMAILS_KEY, code, 'preview', lang, texts],
    retry: false,
    staleTime: Infinity,
    placeholderData: (previous) => previous,
    queryFn: async () =>
      unwrap(
        await api.POST('/api/v1/admin/emails/{code}/preview/', {
          params: { path: { code } },
          body: { ...texts, lang }
        })
      )
  });

export async function saveEmail(mail: Email, texts: Texts) {
  // An untouched text is sent empty: it keeps following the original one.
  const body = Object.fromEntries(
    Object.entries(texts).map(([field, text]) => [field, text === mail.default[field] ? '' : text])
  );
  const params = { path: { code: mail.code } };
  return unwrap(await api.PUT('/api/v1/admin/emails/{code}/', { params, body }));
}

export async function resetEmail(code: string) {
  unwrap(await api.DELETE('/api/v1/admin/emails/{code}/', { params: { path: { code } } }));
}

export async function sendTest(code: string, lang: Lang) {
  const params = { path: { code } };
  const { error, response } = await api.POST('/api/v1/admin/emails/{code}/test/', {
    params,
    body: { lang }
  });
  unwrap({ error, response });
}
