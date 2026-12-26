'use client';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { unwrap } from '@/lib/api/page';
import { upcomingApi } from '@/lib/api/upcoming';
import { usePointsReason } from './use-points-reason';

/** Balance and last movements of a user, read before giving points. */
export function UserPoints({ user }: { user: string }) {
  const t = useTranslations('points');
  const format = useFormatter();
  const reason = usePointsReason();
  const { data, isError } = useQuery({
    queryKey: ['admin', 'users', user, 'points'],
    queryFn: async () =>
      unwrap(
        await upcomingApi.GET('/api/v1/admin/users/{id}/points/', {
          params: { path: { id: user } }
        })
      )
  });
  if (isError) return <p className='text-destructive'>{t('loadError')}</p>;
  if (!data) return <p>…</p>;
  return (
    <div className='grid gap-2'>
      <p className='font-medium'>{t('balance', { points: data.balance })}</p>
      {data.last_movements.length > 0 && (
        <ul className='text-muted-foreground grid max-h-40 gap-1 overflow-y-auto text-sm'>
          {data.last_movements.map((m) => (
            <li key={m.id} className='flex justify-between gap-2'>
              <span>
                {format.dateTime(new Date(m.created_at), { dateStyle: 'short' })} ·{' '}
                {reason(m.reason)}
              </span>
              <span>{format.number(m.delta, { signDisplay: 'exceptZero' })}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
