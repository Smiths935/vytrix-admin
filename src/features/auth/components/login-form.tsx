'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  getMultiFactorResolver,
  sendEmailVerification,
  sendPasswordResetEmail,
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
import { createTotpSecret, TotpEnroll } from './totp-enroll';

type Step =
  | { name: 'credentials' }
  | { name: 'mfa'; resolver: MultiFactorResolver; enrolled: boolean }
  | { name: 'enroll'; user: User; secret: TotpSecret };

type Message =
  | 'notStaff'
  | 'verifyEmail'
  | 'verifyEmailFailed'
  | 'totpDisabled'
  | 'serverDown'
  | 'genericError';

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
    // The API has no error code for these two cases, only its messages.
    if (/TOTP|adresse e-mail/.test(err.detail ?? '')) return 'needsSetup';
    throw new LoginError('notStaff');
  }
}

async function startEnrollment(user: User): Promise<Step> {
  // Firebase only accepts a second factor on a verified e-mail.
  if (!user.emailVerified) {
    try {
      await sendEmailVerification(user);
    } catch {
      throw new LoginError('verifyEmailFailed');
    }
    throw new LoginError('verifyEmail');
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
      else setStep(await startEnrollment(user));
    } catch (err) {
      await leave();
      setStep({ name: 'credentials' });
      throw err;
    }
  }

  async function resetPassword() {
    setError(null);
    setNotice(null);
    if (!email.trim()) return setError(t('emailFirst'));
    setBusy(true);
    try {
      await sendPasswordResetEmail(firebaseAuth(), email.trim());
      setNotice(t('resetSent'));
    } catch (err) {
      const code = codeOf(err);
      // Same answer for an unknown address, so the page does not reveal who has an account.
      if (code === 'auth/user-not-found') setNotice(t('resetSent'));
      else if (code === 'auth/too-many-requests') setError(t('tooManyRequests'));
      else if (code === 'auth/invalid-email') setError(t('emailFirst'));
      else setError(t('genericError'));
    } finally {
      setBusy(false);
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
        <Button type='button' variant='link' disabled={busy} onClick={resetPassword}>
          {t('forgotPassword')}
        </Button>
      )}
    </form>
  );
}
