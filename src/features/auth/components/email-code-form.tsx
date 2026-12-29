'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { codeErrorKey, confirmEmailCode, sendEmailCode } from '../email-codes';
import { CodeField } from './code-field';
import { ResendButton } from './resend-button';

/** Confirms the staff member's address with the six-digit code of the Vytrix e-mail. */
export function EmailCodeForm({
  email,
  initialWait,
  onVerified,
  onCancel
}: {
  email: string;
  initialWait: number;
  onVerified: () => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations('auth');
  const locale = useLocale();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await confirmEmailCode(code);
      await onVerified();
    } catch (err) {
      setError(t(codeErrorKey(err)));
      setCode('');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    try {
      return (await sendEmailCode(locale)).wait;
    } catch (err) {
      setError(t(codeErrorKey(err)));
      return null;
    }
  }

  return (
    <form onSubmit={onSubmit} className='flex w-full max-w-sm flex-col gap-4'>
      <h1 className='text-2xl font-semibold'>{t('verifyEmailTitle')}</h1>
      <p className='text-muted-foreground text-sm'>{t('verifyEmailHelp', { email })}</p>
      <CodeField value={code} onChange={setCode} />
      {error && (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      )}
      <Button type='submit' disabled={busy || code.length < 6}>
        {t('verify')}
      </Button>
      <ResendButton initialWait={initialWait} disabled={busy} onResend={resend} />
      <Button type='button' variant='ghost' disabled={busy} onClick={onCancel}>
        {t('backToSignIn')}
      </Button>
    </form>
  );
}
