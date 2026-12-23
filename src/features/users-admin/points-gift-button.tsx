'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';

/** Goodwill gesture, in loyalty points only. */
export function PointsGiftButton({ user, email }: { user: string; email: string }) {
  const t = useTranslations('users');
  const [points, setPoints] = useState('');
  // One key per opened dialog: confirming twice gives the points once.
  const [key, setKey] = useState('');
  return (
    <ActionDialog
      label={t('givePoints')}
      title={`${t('givePoints')} · ${email}`}
      description={t('givePointsHelp')}
      withReason
      ready={Number(points) > 0}
      invalidate={[]}
      onOpen={() => {
        setPoints('');
        setKey(crypto.randomUUID());
      }}
      onConfirm={async (reason) => {
        const { error, response } = await api.POST('/api/v1/admin/users/{id}/points/', {
          params: { path: { id: user } },
          body: { points: Number(points), reason, idempotency_key: key }
        });
        if (error || !response.ok) unwrap({ error, response });
      }}
    >
      <div className='grid gap-2'>
        <Label htmlFor='gift-points'>{t('points')}</Label>
        <Input
          id='gift-points'
          inputMode='numeric'
          required
          value={points}
          onChange={(e) => setPoints(e.target.value.replace(/\D/g, ''))}
        />
      </div>
    </ActionDialog>
  );
}
