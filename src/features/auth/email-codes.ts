import { api } from '@/lib/api/client';
import { ApiError, unwrap } from '@/lib/api/page';

const language = (locale: string) => (locale === 'en' ? 'en' : 'fr');

/** Sends the code that confirms the address of the signed-in account. */
export async function sendEmailCode(locale: string) {
  try {
    const sent = unwrap(
      await api.POST('/api/v1/auth/email-code/', { body: { locale: language(locale) } })
    );
    return { verified: sent.verified, wait: sent.resend_after };
  } catch (err) {
    // A code left moments ago and is still valid: ask for it instead of failing.
    if (err instanceof ApiError && err.code === 'too_soon') {
      return { verified: false, wait: err.retryAfter ?? 60 };
    }
    throw err;
  }
}

export async function confirmEmailCode(code: string) {
  unwrap(await api.POST('/api/v1/auth/email-code/confirm/', { body: { code } }));
}

/** Same answer whether the address has an account or not. Returns the wait before a new code. */
export async function requestPasswordReset(email: string, locale: string) {
  const body = { email, locale: language(locale) } as const;
  return unwrap(await api.POST('/api/v1/auth/password-reset/', { body })).resend_after;
}

export async function confirmPasswordReset(values: {
  email: string;
  code: string;
  new_password: string;
  locale: string;
}) {
  const body = { ...values, locale: language(values.locale) } as const;
  const { error, response } = await api.POST('/api/v1/auth/password-reset/confirm/', { body });
  unwrap({ error, response });
}

/** Key of the `auth` message for a refused code or password. */
export function codeErrorKey(err: unknown) {
  if (!(err instanceof ApiError)) return 'genericError';
  if (err.code === 'invalid_code') return 'invalidCode';
  if (err.code === 'password_too_short') return 'passwordTooShort';
  if (err.code === 'password_too_weak') return 'passwordTooWeak';
  if (err.status === 429) return 'tooManyRequests';
  return err.status === 503 ? 'mailUnavailable' : 'genericError';
}
