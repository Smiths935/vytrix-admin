'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCan } from '@/hooks/use-can';
import { api } from '@/lib/api/client';
import { ApiError, unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { fromDoualaInput } from '@/lib/douala-time';

type Campaign = components['schemas']['Campaign'];
type CampaignInput = components['schemas']['CampaignRequest'];

const KEY = ['admin', 'campaigns'] as const;
const AUDIENCES = ['all', 'buyers', 'sellers', 'riders'] as const;

/** City names by id. The API only lists cities for staff who manage the delivery network. */
function useCities() {
  const can = useCan();
  const { data } = useQuery({
    queryKey: ['admin', 'cities', 'all'],
    enabled: can('partner.manage'),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/admin/cities/', { params: { query: { page: 1, page_size: 100 } } })
      )
  });
  return data?.results;
}

function ScheduleButton({ campaign }: { campaign: Campaign }) {
  const t = useTranslations('campaigns');
  const [at, setAt] = useState('');
  const [open, setOpen] = useState(false);
  const { data } = useQuery({
    queryKey: [...KEY, campaign.id, 'audience'],
    enabled: open,
    staleTime: 0,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/admin/campaigns/{id}/audience/', {
          params: { path: { id: campaign.id } }
        })
      )
  });
  return (
    <ActionDialog
      label={t('schedule')}
      title={`${t('schedule')} · ${campaign.title}`}
      description={data ? t('scheduleHelp', { count: data.people }) : t('counting')}
      ready={Boolean(at && data)}
      invalidate={[KEY]}
      onOpen={() => {
        setAt('');
        setOpen(true);
      }}
      onConfirm={async () => {
        const scheduled_at = fromDoualaInput(at);
        if (new Date(scheduled_at) <= new Date()) throw new ApiError(400, t('pastDate'));
        return unwrap(
          await api.POST('/api/v1/admin/campaigns/{id}/schedule/', {
            params: { path: { id: campaign.id } },
            body: { scheduled_at }
          })
        );
      }}
    >
      <p className='bg-muted rounded-md p-3 text-sm whitespace-pre-wrap'>{campaign.body}</p>
      <div className='grid gap-2'>
        <Label htmlFor='campaign-at'>{t('sendAt')}</Label>
        <Input
          id='campaign-at'
          type='datetime-local'
          required
          value={at}
          onChange={(e) => setAt(e.target.value)}
        />
      </div>
    </ActionDialog>
  );
}

function CancelButton({ campaign }: { campaign: Campaign }) {
  const t = useTranslations('campaigns');
  return (
    <ActionDialog
      label={t('cancel')}
      title={`${t('cancel')} · ${campaign.title}`}
      description={t('cancelHelp')}
      destructive
      invalidate={[KEY]}
      onConfirm={async () =>
        unwrap(
          await api.POST('/api/v1/admin/campaigns/{id}/cancel/', {
            params: { path: { id: campaign.id } }
          })
        )
      }
    />
  );
}

export function CampaignsTable() {
  const t = useTranslations('campaigns');
  const format = useFormatter();
  const cities = useCities();
  const fields: RecordField[] = [
    { name: 'title', label: t('name'), type: 'text' },
    {
      name: 'audience',
      label: t('audience'),
      type: 'select',
      options: AUDIENCES.map((value) => ({ value, label: t(`audiences.${value}`) }))
    },
    { name: 'body', label: t('body'), type: 'textarea' }
  ];
  if (cities) {
    fields.push({
      name: 'city',
      label: t('city'),
      type: 'select',
      optional: true,
      hint: t('cityHint'),
      options: cities.map((c) => ({ value: c.id, label: c.name }))
    });
  }
  const columns: Column<Campaign>[] = [
    {
      header: t('name'),
      cell: (c) => (
        <div className='grid max-w-md whitespace-normal'>
          <span className='font-medium'>{c.title}</span>
          <span className='text-muted-foreground line-clamp-2 text-xs'>{c.body}</span>
        </div>
      )
    },
    {
      header: t('audience'),
      cell: (c) => {
        const city = c.city?.name;
        return `${t(`audiences.${c.audience ?? 'all'}`)}${city ? ` · ${city}` : ''}`;
      }
    },
    {
      header: t('sendAt'),
      cell: (c) =>
        c.scheduled_at
          ? format.dateTime(new Date(c.scheduled_at), { dateStyle: 'short', timeStyle: 'short' })
          : '—'
    },
    { header: t('sentCount'), cell: (c) => c.sent_count },
    {
      header: t('status'),
      cell: (c) => <StatusBadge status={c.current_status} resource='notificationcampaign' />
    },
    {
      header: t('actions'),
      cell: (c) => (
        <div className='flex flex-wrap gap-2'>
          {c.current_status === 'draft' && (
            <>
              <RecordDialog<CampaignInput>
                label={t('edit')}
                title={t('edit')}
                fields={fields}
                initial={c}
                invalidate={[KEY]}
                onSave={async (body) =>
                  unwrap(
                    await api.PATCH('/api/v1/admin/campaigns/{id}/', {
                      params: { path: { id: c.id } },
                      body
                    })
                  )
                }
              />
              <ScheduleButton campaign={c} />
              <DeleteButton
                name={c.title}
                invalidate={[KEY]}
                onDelete={async () =>
                  unwrap(
                    await api.DELETE('/api/v1/admin/campaigns/{id}/', {
                      params: { path: { id: c.id } }
                    })
                  )
                }
              />
            </>
          )}
          {['draft', 'scheduled'].includes(c.current_status) && <CancelButton campaign={c} />}
        </div>
      )
    }
  ];
  return (
    <div className='grid gap-4'>
      <div>
        <RecordDialog<CampaignInput>
          label={t('create')}
          title={t('create')}
          fields={fields}
          initial={{ audience: 'all' }}
          invalidate={[KEY]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/campaigns/', { body }))}
        />
      </div>
      <ResourceTable
        queryKey={KEY}
        rowKey={(c) => c.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/campaigns/', { params: { query } }))
        }
      />
    </div>
  );
}
