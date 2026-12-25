'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

/** Asks for a new code once the wait imposed by vytrix-api is over. */
export function ResendButton({
  initialWait,
  disabled,
  onResend
}: {
  initialWait: number;
  disabled: boolean;
  /** Returns the new wait in seconds, or null when no code was sent. */
  onResend: () => Promise<number | null>;
}) {
  const t = useTranslations('auth');
  const [wait, setWait] = useState(initialWait);
  const waiting = wait > 0;

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setWait((left) => left - 1), 1000);
    return () => clearInterval(timer);
  }, [waiting]);

  const label = wait > 120 ? 'resendInMinutes' : 'resendIn';
  return (
    <Button
      type='button'
      variant='link'
      disabled={disabled || waiting}
      onClick={async () => {
        const next = await onResend();
        if (next !== null) setWait(next);
      }}
    >
      {waiting ? t(label, { seconds: wait, minutes: Math.ceil(wait / 60) }) : t('resend')}
    </Button>
  );
}
