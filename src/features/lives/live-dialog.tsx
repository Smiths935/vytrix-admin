'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { useStaffAction } from '@/components/data/action-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Live = components['schemas']['Live'];
type LiveMessage = components['schemas']['StaffLiveMessage'];

const PAGE_SIZE = 50;
const REFRESH_MS = 10_000;

function Comments({ live }: { live: Live }) {
  const t = useTranslations('lives');
  const format = useFormatter();
  const queryKey = ['admin', 'live-messages', live.id];
  const { run, busy } = useStaffAction([queryKey]);
  const [page, setPage] = useState(1);
  // Removing also bans the author from this live: a second click confirms.
  const [asked, setAsked] = useState<string | null>(null);
  const { data, isError } = useQuery({
    queryKey: [...queryKey, page],
    refetchInterval: live.current_status === 'live' ? REFRESH_MS : false,
    placeholderData: (prev) => prev,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/admin/live-messages/', {
          params: { query: { live: live.id, page, page_size: PAGE_SIZE } }
        })
      )
  });

  async function remove(message: LiveMessage) {
    const removed = await run(async () => {
      const { error, response } = await api.DELETE('/api/v1/admin/live-messages/{id}/', {
        params: { path: { id: message.id } }
      });
      if (!response.ok) unwrap({ error, response });
    });
    if (removed) setAsked(null);
  }

  if (isError) return <p className='text-destructive'>{t('commentsError')}</p>;
  if (!data) return <p>…</p>;
  if (data.count === 0) return <p className='text-muted-foreground'>{t('noComment')}</p>;
  const pages = Math.ceil(data.count / PAGE_SIZE);
  return (
    <>
      <ul className='grid gap-2'>
        {data.results.map((m) => (
          <li key={m.id} className='flex items-start justify-between gap-2 rounded-md border p-2'>
            <div className='min-w-0'>
              <p className='text-muted-foreground flex items-center gap-2 text-xs'>
                <span className='truncate'>{m.author_email}</span>
                <span>{format.dateTime(new Date(m.created_at), { timeStyle: 'short' })}</span>
                {m.removed_at && <Badge variant='outline'>{t('removed')}</Badge>}
                {m.author_muted && <Badge variant='outline'>{t('muted')}</Badge>}
              </p>
              <p className={cn('break-words', m.removed_at && 'line-through')}>{m.body}</p>
              {asked === m.id && <p className='text-destructive text-xs'>{t('removeHelp')}</p>}
            </div>
            {!m.removed_at &&
              (asked === m.id ? (
                <span className='flex shrink-0 gap-2'>
                  <Button size='sm' variant='destructive' disabled={busy} onClick={() => remove(m)}>
                    {t('confirmRemove')}
                  </Button>
                  <Button size='sm' variant='ghost' onClick={() => setAsked(null)}>
                    {t('cancel')}
                  </Button>
                </span>
              ) : (
                <Button size='sm' variant='outline' onClick={() => setAsked(m.id)}>
                  {t('remove')}
                </Button>
              ))}
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className='flex items-center justify-end gap-2'>
          <Button
            size='sm'
            variant='outline'
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            {t('previous')}
          </Button>
          {page}/{pages}
          <Button
            size='sm'
            variant='outline'
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            {t('next')}
          </Button>
        </div>
      )}
    </>
  );
}

/** Products and comments of a live. The video itself is watched in the app. */
export function LiveDialog({ live, onClose }: { live: Live; onClose: () => void }) {
  const t = useTranslations('lives');
  const money = useMoney();
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{live.title}</DialogTitle>
          <DialogDescription>{live.shop_name}</DialogDescription>
        </DialogHeader>
        <h3 className='font-medium'>{t('products')}</h3>
        {live.products.length === 0 && <p className='text-muted-foreground'>{t('noProduct')}</p>}
        <ul className='grid gap-1'>
          {live.products.map(({ product, title, price_xaf, live_price_xaf }) => (
            <li key={product.id} className='flex flex-wrap items-center gap-2'>
              {title} · {money(live_price_xaf ?? price_xaf)}
              {live.pinned_product?.id === product.id && (
                <Badge variant='outline'>{t('pinned')}</Badge>
              )}
            </li>
          ))}
        </ul>
        <h3 className='font-medium'>{t('comments')}</h3>
        <Comments live={live} />
      </DialogContent>
    </Dialog>
  );
}
