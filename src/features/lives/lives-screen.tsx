'use client';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Button } from '@/components/ui/button';
import { useFeatures } from '@/hooks/use-features';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { LiveDialog } from './live-dialog';

type Live = components['schemas']['Live'];

const LIVES = ['admin', 'lives'] as const;

function StopButton({ live }: { live: Live }) {
  const t = useTranslations('lives');
  return (
    <ActionDialog
      label={t('stop')}
      title={`${t('stop')} · ${live.title}`}
      description={t('stopHelp')}
      destructive
      withReason
      invalidate={[LIVES]}
      onConfirm={async (reason) =>
        unwrap(
          await api.POST('/api/v1/admin/lives/{id}/stop/', {
            params: { path: { id: live.id } },
            body: { reason }
          })
        )
      }
    />
  );
}

export function LivesScreen() {
  const t = useTranslations('lives');
  const on = useFeatures()('lives');
  const format = useFormatter();
  const [opened, setOpened] = useState<Live | null>(null);
  const statuses = useStatusOptions('livesession', ['scheduled', 'live', 'ended']);
  const columns: Column<Live>[] = [
    {
      header: t('date'),
      cell: (l) =>
        format.dateTime(new Date(l.started_at ?? l.starts_at), {
          dateStyle: 'short',
          timeStyle: 'short'
        })
    },
    { header: t('shop'), cell: (l) => l.shop_name },
    {
      header: t('liveTitle'),
      cell: (l) => <p className='max-w-xs whitespace-normal'>{l.title}</p>
    },
    {
      header: t('viewers'),
      cell: (l) =>
        l.current_status === 'live'
          ? t('viewersNow', { now: l.viewers ?? 0, peak: l.peak_viewers ?? 0 })
          : l.current_status === 'ended'
            ? t('viewersPeak', { peak: l.peak_viewers ?? 0 })
            : '—'
    },
    {
      header: t('status'),
      cell: (l) => <StatusBadge status={l.current_status} resource='livesession' />
    },
    {
      header: t('actions'),
      cell: (l) => (
        <div className='flex flex-wrap gap-2'>
          <Button size='sm' variant='outline' onClick={() => setOpened(l)}>
            {t('open')}
          </Button>
          {l.current_status !== 'ended' && <StopButton live={l} />}
        </div>
      )
    }
  ];
  if (!on) return <p className='text-muted-foreground'>{t('off')}</p>;
  return (
    <>
      <ResourceTable
        queryKey={LIVES}
        rowKey={(l) => l.id}
        columns={columns}
        filters={[{ name: 'status', label: t('status'), options: statuses }]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/lives/', { params: { query } }))
        }
      />
      {opened && <LiveDialog live={opened} onClose={() => setOpened(null)} />}
    </>
  );
}
