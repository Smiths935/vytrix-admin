'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Payment = components['schemas']['StaffPayment'];

const PURPOSES = ['order', 'subscription', 'wallet_topup', 'group_buy', 'inspection'] as const;
const STATUSES = [
  'in_reconciliation',
  'created',
  'accepted',
  'processing',
  'completed',
  'failed'
] as const;

export function PaymentsTable() {
  const t = useTranslations('payments');
  const format = useFormatter();
  const money = useMoney();
  const columns: Column<Payment>[] = [
    {
      header: t('date'),
      cell: (p) =>
        format.dateTime(new Date(p.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('payer'), cell: (p) => p.email },
    { header: t('purpose'), cell: (p) => t(`purposes.${p.purpose}`) },
    { header: t('provider'), cell: (p) => t(`providers.${p.provider}`) },
    { header: t('amount'), cell: (p) => money(p.amount_xaf) },
    { header: t('fee'), cell: (p) => money(p.fee_xaf ?? 0) },
    { header: t('status'), cell: (p) => <StatusBadge status={paymentStatus(p)} /> },
    { header: t('note'), cell: (p) => p.failure_code || p.applied_note || '—' },
    {
      header: t('reference'),
      cell: (p) => <span className='font-mono text-xs'>{p.deposit_id}</span>
    }
  ];
  return (
    <ResourceTable
      queryKey={['admin', 'payments']}
      rowKey={(p) => p.id}
      columns={columns}
      searchLabel={t('search')}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: STATUSES.map((value) => ({ value, label: t(`statuses.${value}`) }))
        },
        {
          name: 'purpose',
          label: t('purpose'),
          options: PURPOSES.map((value) => ({ value, label: t(`purposes.${value}`) }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/payments/', { params: { query } }))
      }
    />
  );
}

/** `accepted` means "received by the operator" here, not "agreed" as in seller offers. */
function paymentStatus(payment: Payment) {
  return payment.current_status === 'accepted' ? 'processing' : payment.current_status;
}
