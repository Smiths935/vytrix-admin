'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Sanction = components['schemas']['Sanction'];
type Appeal = components['schemas']['Appeal'];

const SANCTIONS = ['admin', 'sanctions'] as const;
const APPEALS = ['admin', 'appeals'] as const;

function DecideAction({ appeal, accept }: { appeal: Appeal; accept: boolean }) {
  const t = useTranslations('sanctions');
  return (
    <ActionDialog
      label={accept ? t('accept') : t('reject')}
      title={accept ? t('acceptTitle') : t('rejectTitle')}
      description={accept ? t('acceptHelp') : t('rejectHelp')}
      destructive={!accept}
      withReason
      invalidate={[APPEALS, SANCTIONS, ['admin', 'users']]}
      onConfirm={async (reasoning) =>
        unwrap(
          await api.POST('/api/v1/admin/appeals/{id}/decide/', {
            params: { path: { id: appeal.id } },
            body: { accept, reasoning }
          })
        )
      }
    />
  );
}

function AppealsTable() {
  const t = useTranslations('sanctions');
  const ts = useTranslations('status');
  const format = useFormatter();
  const columns: Column<Appeal>[] = [
    {
      header: t('date'),
      cell: (a) =>
        format.dateTime(new Date(a.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    {
      header: t('sanctionRef'),
      cell: (a) => <span className='font-mono text-xs'>{a.sanction.id.slice(-8)}</span>
    },
    {
      header: t('body'),
      cell: (a) => <p className='max-w-md whitespace-pre-wrap'>{a.body}</p>
    },
    { header: t('status'), cell: (a) => <StatusBadge status={a.current_status} /> },
    {
      header: t('actions'),
      cell: (a) =>
        a.current_status === 'open' && (
          <div className='flex gap-2'>
            <DecideAction appeal={a} accept />
            <DecideAction appeal={a} accept={false} />
          </div>
        )
    }
  ];
  return (
    <ResourceTable
      queryKey={APPEALS}
      rowKey={(a) => a.id}
      columns={columns}
      filters={[
        {
          name: 'status',
          label: t('status'),
          initial: 'open',
          options: ['open', 'accepted', 'rejected'].map((value) => ({ value, label: ts(value) }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/appeals/', { params: { query } }))
      }
    />
  );
}

function SanctionsTable() {
  const t = useTranslations('sanctions');
  const ts = useTranslations('status');
  const format = useFormatter();
  const columns: Column<Sanction>[] = [
    {
      header: t('date'),
      cell: (s) =>
        format.dateTime(new Date(s.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    {
      header: t('sanctionRef'),
      cell: (s) => <span className='font-mono text-xs'>{s.id.slice(-8)}</span>
    },
    { header: t('type'), cell: (s) => t(`types.${s.type}`) },
    { header: t('cause'), cell: (s) => t(`causes.${s.cause}`) },
    { header: t('status'), cell: (s) => <StatusBadge status={s.current_status} /> }
  ];
  return (
    <ResourceTable
      queryKey={SANCTIONS}
      rowKey={(s) => s.id}
      columns={columns}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: ['active', 'contested', 'revoked', 'expired'].map((value) => ({
            value,
            label: ts(value)
          }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/sanctions/', { params: { query } }))
      }
    />
  );
}

export function SanctionsScreen() {
  const t = useTranslations('sanctions');
  return (
    <div className='grid gap-8'>
      <section className='grid gap-3'>
        <h2 className='text-lg font-semibold'>{t('appealsTitle')}</h2>
        <AppealsTable />
      </section>
      <section className='grid gap-3'>
        <h2 className='text-lg font-semibold'>{t('sanctionsTitle')}</h2>
        <SanctionsTable />
      </section>
    </div>
  );
}
