'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Attachments } from '@/components/data/attachments';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { useFeatures } from '@/hooks/use-features';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { upcomingApi, type Sanction } from '@/lib/api/upcoming';
import { CAUSES } from './causes';

type Appeal = components['schemas']['StaffAppeal'];

const sellerOf = ({ seller }: Sanction | Appeal) => (
  <div>
    <p>{seller.shops.join(', ') || seller.name}</p>
    <p className='text-muted-foreground text-xs'>{seller.email}</p>
  </div>
);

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
      header: t('seller'),
      cell: sellerOf
    },
    {
      header: t('body'),
      cell: (a) => (
        <div className='grid max-w-md gap-2'>
          <p className='whitespace-pre-wrap'>{a.body}</p>
          <Attachments files={a.attachments} />
        </div>
      )
    },
    {
      header: t('status'),
      cell: (a) => <StatusBadge status={a.current_status} resource='sanctionappeal' />
    },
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

function RevokeAction({ sanction }: { sanction: Sanction }) {
  const t = useTranslations('sanctions');
  return (
    <ActionDialog
      label={t('revoke')}
      title={t('revokeTitle')}
      description={t('revokeHelp')}
      withReason
      invalidate={[SANCTIONS, APPEALS, ['admin', 'users']]}
      onConfirm={async (reason) =>
        unwrap(
          await upcomingApi.POST('/api/v1/admin/sanctions/{id}/revoke/', {
            params: { path: { id: sanction.id } },
            body: { reason }
          })
        )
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
    { header: t('seller'), cell: sellerOf },
    { header: t('order'), cell: (s) => s.order_number || '—' },
    {
      header: t('type'),
      cell: (s) => (
        <div>
          <p>{t(`types.${s.type}`)}</p>
          {s.automatic !== undefined && (
            <p className='text-muted-foreground text-xs'>
              {s.automatic ? t('automatic') : t('manual')}
            </p>
          )}
        </div>
      )
    },
    {
      header: t('cause'),
      cell: (s) => (
        <div className='max-w-xs whitespace-normal'>
          <p>{t(`causes.${s.cause}`)}</p>
          {s.comment && <p className='text-muted-foreground text-xs'>{s.comment}</p>}
        </div>
      )
    },
    {
      header: t('until'),
      cell: (s) =>
        s.expires_at
          ? format.dateTime(new Date(s.expires_at), { dateStyle: 'short', timeStyle: 'short' })
          : t('noEnd')
    },
    {
      header: t('status'),
      cell: (s) => <StatusBadge status={s.current_status} resource='sanction' />
    },
    {
      header: t('actions'),
      cell: (s) =>
        ['active', 'contested'].includes(s.current_status ?? '') && <RevokeAction sanction={s} />
    }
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
        },
        {
          name: 'type',
          label: t('type'),
          options: (['warning', 'suspension'] as const).map((value) => ({
            value,
            label: t(`types.${value}`)
          }))
        },
        {
          name: 'cause',
          label: t('cause'),
          options: CAUSES.map((value) => ({ value, label: t(`causes.${value}`) }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await upcomingApi.GET('/api/v1/admin/sanctions/', { params: { query } }))
      }
    />
  );
}

export function SanctionsScreen() {
  const t = useTranslations('sanctions');
  const on = useFeatures();
  if (!on('sanctions')) return <p className='text-muted-foreground'>{t('frozen')}</p>;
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
