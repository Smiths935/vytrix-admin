'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { multiFactor, TotpMultiFactorGenerator, type TotpSecret, type User } from 'firebase/auth';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { CodeField } from './code-field';

const ISSUER = 'Vytrix Admin';

/** Asks Firebase for a new TOTP key. Needs a recent sign-in and a verified e-mail. */
export async function createTotpSecret(user: User) {
  const session = await multiFactor(user).getSession();
  return TotpMultiFactorGenerator.generateSecret(session);
}

/** First sign-in of a staff member: links their authenticator app to the account. */
export function TotpEnroll({
  user,
  secret,
  onEnrolled
}: {
  user: User;
  secret: TotpSecret;
  onEnrolled: () => void;
}) {
  const t = useTranslations('auth');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const assertion = TotpMultiFactorGenerator.assertionForEnrollment(secret, code);
      await multiFactor(user).enroll(assertion, ISSUER);
      onEnrolled();
    } catch (err) {
      const invalid = (err as { code?: string }).code === 'auth/invalid-verification-code';
      setError(invalid ? t('invalidCode') : t('enrollFailed'));
      setCode('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className='flex w-full max-w-sm flex-col gap-4'>
      <h1 className='text-2xl font-semibold'>{t('enrollTitle')}</h1>
      <p className='text-muted-foreground text-sm'>{t('enrollHelp')}</p>
      {/* Always black on white, in dark mode too: some phone cameras cannot read inverted codes. */}
      <div className='self-center rounded-lg border bg-white p-2'>
        <QRCodeSVG
          value={secret.generateQrCodeUrl(user.email ?? '', ISSUER)}
          size={192}
          marginSize={2}
          title={t('enrollQr')}
        />
      </div>
      <div className='grid gap-1 text-sm'>
        <p className='text-muted-foreground'>{t('enrollManual')}</p>
        <code className='bg-muted rounded-md px-2 py-1.5 break-all select-all'>
          {secret.secretKey}
        </code>
      </div>
      <CodeField value={code} onChange={setCode} />
      {error && (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      )}
      <Button type='submit' disabled={busy || code.length < 6}>
        {t('enrollConfirm')}
      </Button>
    </form>
  );
}
