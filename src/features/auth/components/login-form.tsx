'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  getMultiFactorResolver,
  signInWithEmailAndPassword,
  signOut,
  TotpMultiFactorGenerator,
  type MultiFactorError,
  type MultiFactorResolver
} from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import { firebaseAuth } from '@/lib/firebase';

type Step = 'credentials' | 'mfa';

export function LoginForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [resolver, setResolver] = useState<MultiFactorResolver | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // After Firebase sign-in: check with vytrix-api that this account is active staff.
  async function finish() {
    const user = firebaseAuth().currentUser;
    if (!user) return;
    await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: await user.getIdToken(true) })
    });
    try {
      const { error } = await api.GET('/api/v1/admin/me/');
      if (error) throw new Error('forbidden');
    } catch {
      await signOut(firebaseAuth());
      throw new Error('notStaff');
    }
    router.replace('/dashboard/overview');
  }

  async function onCredentials(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(firebaseAuth(), email, password);
      await finish();
    } catch (err) {
      const e2 = err as { code?: string; message?: string };
      if (e2.code === 'auth/multi-factor-auth-required') {
        setResolver(getMultiFactorResolver(firebaseAuth(), err as MultiFactorError));
        setStep('mfa');
      } else if (e2.message === 'notStaff') {
        setError(t('notStaff'));
      } else if (e2.code?.startsWith('auth/')) {
        setError(t('invalidCredentials'));
      } else {
        setError(t('genericError'));
      }
    } finally {
      setBusy(false);
    }
  }

  async function onCode(e: React.FormEvent) {
    e.preventDefault();
    if (!resolver) return;
    setBusy(true);
    setError(null);
    try {
      const hint = resolver.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID);
      if (!hint) throw new Error('no totp');
      await resolver.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code));
      await finish();
    } catch (err) {
      setError((err as Error).message === 'notStaff' ? t('notStaff') : t('invalidCode'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={step === 'credentials' ? onCredentials : onCode}
      className='flex w-full max-w-sm flex-col gap-4'
    >
      <h1 className='text-2xl font-semibold'>
        {step === 'credentials' ? t('title') : t('mfaTitle')}
      </h1>
      {step === 'credentials' ? (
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
      ) : (
        <div className='grid gap-2'>
          <p className='text-muted-foreground text-sm'>{t('mfaHelp')}</p>
          <Label htmlFor='code'>{t('mfaCode')}</Label>
          <Input
            id='code'
            inputMode='numeric'
            autoComplete='one-time-code'
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        </div>
      )}
      {error && (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      )}
      <Button type='submit' disabled={busy}>
        {step === 'credentials' ? t('signIn') : t('verify')}
      </Button>
    </form>
  );
}
