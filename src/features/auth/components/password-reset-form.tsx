'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { codeErrorKey, confirmPasswordReset, requestPasswordReset } from '../email-codes';
import { CodeField } from './code-field';
import { ResendButton } from './resend-button';

/** Forgotten password: the address, then the code of the Vytrix e-mail and the new password. */
export function PasswordResetForm({
  initialEmail,
  onDone,
  onCancel
}: {
  initialEmail: string;
  onDone: (email: string) => void;
  onCancel: () => void;
}) {
  const t = useTranslations('auth');
  const locale = useLocale();
  const [email, setEmail] = useState(initialEmail);
  /** Wait before a new code; null while no code was asked for. */
  const [wait, setWait] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const asked = wait !== null;

  async function request() {
    setError(null);
    try {
      return await requestPasswordReset(email.trim(), locale);
    } catch (err) {
      setError(t(codeErrorKey(err)));
      return null;
    }
  }

  async function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!asked) return setWait(await request());
      await confirmPasswordReset({ email: email.trim(), code, new_password: password, locale });
      onDone(email.trim());
    } catch (err) {
      const key = codeErrorKey(err);
      setError(t(key));
      if (key === 'invalidCode') setCode('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className='flex w-full max-w-sm flex-col gap-4'>
      <h1 className='text-2xl font-semibold'>{t('resetTitle')}</h1>
      <p className='text-muted-foreground text-sm'>
        {asked ? t('resetSent', { email: email.trim() }) : t('resetHelp')}
      </p>
      {asked ? (
        <>
          <CodeField value={code} onChange={setCode} />
          <div className='grid gap-2'>
            <Label htmlFor='new-password'>{t('newPassword')}</Label>
            <Input
              id='new-password'
              type='password'
              autoComplete='new-password'
              maxLength={128}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </>
      ) : (
        <div className='grid gap-2'>
          <Label htmlFor='reset-email'>{t('email')}</Label>
          <Input
            id='reset-email'
            type='email'
            autoComplete='username'
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      )}
      {error && (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      )}
      <Button type='submit' disabled={busy || (asked && (code.length < 6 || !password))}>
        {asked ? t('changePassword') : t('sendCode')}
      </Button>
      {asked && <ResendButton initialWait={wait} disabled={busy} onResend={request} />}
      <Button type='button' variant='ghost' disabled={busy} onClick={onCancel}>
        {t('backToSignIn')}
      </Button>
    </form>
  );
}
