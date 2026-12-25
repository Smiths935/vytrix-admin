'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { WalletButton } from './wallet-button';

type Withdrawal = components['schemas']['StaffWithdrawal'];
type Payout = components['schemas']['Payout'];

const WITHDRAWALS = ['admin', 'withdrawals'] as const;
const PAYOUTS = ['admin', 'payouts'] as const;
const DASHBOARD = ['admin', 'dashboard'] as const;
const WITHDRAWAL_STATUSES = [
  'requested',
  'approved',
  'processing',
  'succeeded',
  'failed',
  'rejected'
];
const PAYOUT_STATUSES = ['unknown', 'pending', 'processing', 'succeeded', 'failed'];

function Decision({ item }: { item: Withdrawal }) {
  const t = useTranslations('withdrawals');
  const money = useMoney();
  const params = { path: { id: item.id } };
  const summary = `${item.email}, ${money(item.amount_xaf)}, ${item.phone}.`;
  const invalidate = [WITHDRAWALS, DASHBOARD, ['admin', 'wallet', item.user]];
  return (
    <>
      <ActionDialog
        label={t('approve')}
        title={t('approveTitle')}
        description={`${summary} ${t('approveHelp')}`}
        invalidate={invalidate}
        onConfirm={async () =>
          unwrap(await api.POST('/api/v1/admin/withdrawals/{id}/approve/', { params }))
        }
      />
      <ActionDialog
        label={t('reject')}
        title={t('rejectTitle')}
        description={`${summary} ${t('rejectHelp')}`}
        destructive
        withReason
        invalidate={invalidate}
        onConfirm={async (reason) =>
          unwrap(
            await api.POST('/api/v1/admin/withdrawals/{id}/reject/', { params, body: { reason } })
          )
        }
      />
    </>
  );
}

function Withdrawals() {
  const t = useTranslations('withdrawals');
  const ts = useTranslations('status');
  const tp = useTranslations('payments');
  const format = useFormatter();
  const money = useMoney();
  const columns: Column<Withdrawal>[] = [
    {
      header: t('date'),
      cell: (w) =>
        format.dateTime(new Date(w.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('user'), cell: (w) => w.email },
    {
      header: t('account'),
      cell: (w) =>
        `${tp.has(`providers.${w.provider}`) ? tp(`providers.${w.provider}`) : w.provider} ${w.phone}`
    },
    { header: t('amount'), cell: (w) => money(w.amount_xaf) },
    { header: t('fee'), cell: (w) => money(w.fee_xaf ?? 0) },
    { header: t('mode'), cell: (w) => t(`modes.${w.mode ?? 'manual'}`) },
    {
      header: t('status'),
      cell: (w) => <StatusBadge status={w.current_status} resource='withdrawal' />
    },
    {
      header: t('actions'),
      cell: (w) => (
        <div className='flex flex-wrap gap-2'>
          {w.current_status === 'requested' && <Decision item={w} />}
          <WalletButton user={w.user.id} email={w.email} />
        </div>
      )
    }
  ];
  return (
    <ResourceTable
      queryKey={WITHDRAWALS}
      rowKey={(w) => w.id}
      columns={columns}
      filters={[
        {
          name: 'status',
          label: t('status'),
          initial: 'requested',
          options: WITHDRAWAL_STATUSES.map((value) => ({ value, label: ts(value) }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/withdrawals/', { params: { query } }))
      }
    />
  );
}

function Payouts() {
  const t = useTranslations('withdrawals');
  const ts = useTranslations('status');
  const format = useFormatter();
  const money = useMoney();
  const columns: Column<Payout>[] = [
    {
      header: t('date'),
      cell: (p) =>
        format.dateTime(new Date(p.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('user'), cell: (p) => p.email },
    { header: t('amount'), cell: (p) => money(p.amount_xaf) },
    {
      header: t('reference'),
      cell: (p) => <span className='font-mono text-xs'>{p.payout_id}</span>
    },
    {
      header: t('status'),
      cell: (p) => <StatusBadge status={p.current_status} resource='payout' />
    }
  ];
  return (
    <section className='grid gap-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-lg font-semibold'>{t('payoutsTitle')}</h2>
        <ActionDialog
          label={t('run')}
          title={t('runTitle')}
          description={t('runHelp')}
          invalidate={[PAYOUTS, WITHDRAWALS, DASHBOARD]}
          onConfirm={async () => unwrap(await api.POST('/api/v1/admin/payouts/run/'))}
        />
      </div>
      <p className='text-muted-foreground text-sm'>{t('unknownHelp')}</p>
      <ResourceTable
        queryKey={PAYOUTS}
        rowKey={(p) => p.id}
        columns={columns}
        filters={[
          {
            name: 'status',
            label: t('status'),
            options: PAYOUT_STATUSES.map((value) => ({ value, label: ts(value) }))
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/payouts/', { params: { query } }))
        }
      />
    </section>
  );
}

export function WithdrawalsScreen() {
  return (
    <div className='grid gap-8'>
      <Withdrawals />
      <Payouts />
    </div>
  );
}
