'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  getMultiFactorResolver,
  signInWithEmailAndPassword,
  signOut,
  TotpMultiFactorGenerator,
  type MultiFactorError,
  type MultiFactorResolver,
  type TotpSecret,
  type User
} from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import { ApiError, unwrap } from '@/lib/api/page';
import { firebaseAuth } from '@/lib/firebase';
import { CodeField } from './code-field';
import { EmailCodeForm } from './email-code-form';
import { PasswordResetForm } from './password-reset-form';
import { sendEmailCode } from '../email-codes';
import { createTotpSecret, TotpEnroll } from './totp-enroll';

type Step =
  | { name: 'credentials' }
  | { name: 'mfa'; resolver: MultiFactorResolver; enrolled: boolean }
  | { name: 'enroll'; user: User; secret: TotpSecret }
  | { name: 'verifyEmail'; user: User; wait: number }
  | { name: 'reset' };

type Message = 'notStaff' | 'mailUnavailable' | 'totpDisabled' | 'serverDown' | 'genericError';

/** Stops the sign-in with a message of the `auth` namespace. */
class LoginError extends Error {
  constructor(readonly key: Message) {
    super(key);
  }
}

const WRONG_CREDENTIALS = [
  'auth/invalid-credential',
  'auth/invalid-email',
  'auth/user-not-found',
  'auth/wrong-password'
];

const codeOf = (err: unknown) => (err as { code?: string }).code;

async function leave() {
  await signOut(firebaseAuth());
  await fetch('/api/session', { method: 'DELETE' });
}

/** `needsSetup`: vytrix-api knows the account but wants a verified e-mail or a second factor. */
async function checkStaff(user: User): Promise<'ok' | 'needsSetup'> {
  await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: await user.getIdToken(true) })
  });
  try {
    unwrap(await api.GET('/api/v1/admin/me/'));
    return 'ok';
  } catch (err) {
    if (!(err instanceof ApiError)) throw new LoginError('genericError');
    if (err.status >= 500) throw new LoginError('serverDown');
    if (![401, 403].includes(err.status)) throw new LoginError('genericError');
    // The missing second factor has no error code, only a message.
    if (err.code === 'email_unverified' || /TOTP/.test(err.detail ?? '')) return 'needsSetup';
    throw new LoginError('notStaff');
  }
}

async function startEnrollment(user: User, locale: string): Promise<Step> {
  // Firebase only accepts a second factor on a verified e-mail.
  if (!user.emailVerified) {
    let sent;
    try {
      sent = await sendEmailCode(locale);
    } catch {
      throw new LoginError('mailUnavailable');
    }
    if (!sent.verified) return { name: 'verifyEmail', user, wait: sent.wait };
    // Confirmed elsewhere since this sign-in: Firebase needs a token that says so.
    await user.reload();
    await user.getIdToken(true);
  }
  try {
    return { name: 'enroll', user, secret: await createTotpSecret(user) };
  } catch (err) {
    const disabled = codeOf(err) === 'auth/operation-not-allowed';
    throw new LoginError(disabled ? 'totpDisabled' : 'genericError');
  }
}

export function LoginForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: 'credentials' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function finish(user: User) {
    try {
      if ((await checkStaff(user)) === 'ok') router.replace('/dashboard/overview');
      else setStep(await startEnrollment(user, locale));
    } catch (err) {
      await leave();
      setStep({ name: 'credentials' });
      throw err;
    }
  }

  /** The address is confirmed: goes on with the sign-in, with a token that says so. */
  async function afterEmail(user: User) {
    setError(null);
    try {
      await user.reload();
      await finish(user);
    } catch (err) {
      setStep({ name: 'credentials' });
      setError(t(err instanceof LoginError ? err.key : 'genericError'));
    }
  }

  async function signIn(enrolled: boolean) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { user } = await signInWithEmailAndPassword(firebaseAuth(), email, password);
      await finish(user);
    } catch (err) {
      const code = codeOf(err);
      if (code === 'auth/multi-factor-auth-required') {
        const resolver = getMultiFactorResolver(firebaseAuth(), err as MultiFactorError);
        setCode('');
        setStep({ name: 'mfa', resolver, enrolled });
      } else if (err instanceof LoginError) setError(t(err.key));
      else if (code === 'auth/too-many-requests') setError(t('tooManyRequests'));
      else if (code && WRONG_CREDENTIALS.includes(code)) setError(t('invalidCredentials'));
      else setError(t('genericError'));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(resolver: MultiFactorResolver) {
    setBusy(true);
    setError(null);
    try {
      const hint = resolver.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID);
      if (!hint) throw new LoginError('genericError');
      const assertion = TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code);
      const { user } = await resolver.resolveSignIn(assertion);
      await finish(user);
    } catch (err) {
      setCode('');
      if (err instanceof LoginError) setError(t(err.key));
      else if (codeOf(err) === 'auth/invalid-verification-code') setError(t('invalidCode'));
      else {
        // The pending sign-in only lasts a few minutes: start again from the password.
        setStep({ name: 'credentials' });
        setError(t('sessionExpired'));
      }
    } finally {
      setBusy(false);
    }
  }

  if (step.name === 'enroll') {
    return (
      <TotpEnroll
        user={step.user}
        secret={step.secret}
        // The current token was issued without the second factor: sign in again to get one with it.
        onEnrolled={() => signIn(true)}
      />
    );
  }

  if (step.name === 'verifyEmail') {
    return (
      <EmailCodeForm
        email={step.user.email ?? email}
        initialWait={step.wait}
        onVerified={() => afterEmail(step.user)}
        onCancel={async () => {
          await leave();
          setStep({ name: 'credentials' });
        }}
      />
    );
  }
  if (step.name === 'reset') {
    return (
      <PasswordResetForm
        initialEmail={email}
        onDone={(address) => {
          setEmail(address);
          setPassword('');
          setNotice(t('passwordChanged'));
          setStep({ name: 'credentials' });
        }}
        onCancel={() => setStep({ name: 'credentials' })}
      />
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (step.name === 'mfa') void verifyCode(step.resolver);
        else void signIn(false);
      }}
      className='flex w-full max-w-sm flex-col gap-4'
    >
      <h1 className='text-2xl font-semibold'>{step.name === 'mfa' ? t('mfaTitle') : t('title')}</h1>
      {step.name === 'mfa' ? (
        <>
          <p className='text-muted-foreground text-sm'>
            {step.enrolled ? t('enrolledHelp') : t('mfaHelp')}
          </p>
          <CodeField value={code} onChange={setCode} />
        </>
      ) : (
        <>
          <div className='grid gap-2'>
            <Label htmlFor='email'>{t('email')}</Label>
            <Input
              id='email'
              type='email'
              autoComplete='username'
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='password'>{t('password')}</Label>
            <Input
              id='password'
              type='password'
              autoComplete='current-password'
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </>
      )}
      {error && (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      )}
      {notice && (
        <p role='status' className='text-muted-foreground text-sm'>
          {notice}
        </p>
      )}
      <Button type='submit' disabled={busy}>
        {step.name === 'mfa' ? t('verify') : t('signIn')}
      </Button>
      {step.name === 'credentials' && (
        <Button
          type='button'
          variant='link'
          disabled={busy}
          onClick={() => {
            setError(null);
            setNotice(null);
            setStep({ name: 'reset' });
          }}
        >
          {t('forgotPassword')}
        </Button>
      )}
    </form>
  );
}
