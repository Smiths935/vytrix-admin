'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { useCan } from '@/hooks/use-can';
import { useMoney } from '@/hooks/use-money';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { ORDER_KEYS, OrderButton } from './order-dialog';

type Order = components['schemas']['StaffOrder'];
type Refund = components['schemas']['Refund'];

const STATUSES = [
  'pending_payment',
  'confirmed',
  'shipped',
  'delivered',
  'completed',
  'disputed',
  'refunded',
  'cancelled'
];
const REASONS = [
  'stock_out',
  'cancelled',
  'claim',
  'kyc',
  'late_payment',
  'group_buy_failed'
] as const;

function OrdersTable() {
  const t = useTranslations('orders');
  const format = useFormatter();
  const money = useMoney();
  const columns: Column<Order>[] = [
    { header: t('number'), cell: (o) => o.number },
    {
      header: t('created'),
      cell: (o) =>
        format.dateTime(new Date(o.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('shop'), cell: (o) => o.shop_name },
    { header: t('buyer'), cell: (o) => o.buyer_email },
    { header: t('itemsTotal'), cell: (o) => money(o.items_total_xaf) },
    { header: t('escrow'), cell: (o) => money(o.escrow_xaf) },
    {
      header: t('status'),
      cell: (o) => <StatusBadge status={o.current_status} resource='order' />
    },
    { header: t('actions'), cell: (o) => <OrderButton id={o.id} /> }
  ];
  return (
    <ResourceTable
      queryKey={ORDER_KEYS[0]}
      rowKey={(o) => o.id}
      columns={columns}
      searchLabel={t('search')}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: useStatusOptions('order', STATUSES)
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/orders/', { params: { query } }))
      }
    />
  );
}

function RefundsTable() {
  const t = useTranslations('orders');
  const format = useFormatter();
  const money = useMoney();
  const columns: Column<Refund>[] = [
    {
      header: t('created'),
      cell: (r) =>
        format.dateTime(new Date(r.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('amount'), cell: (r) => money(r.amount_xaf) },
    { header: t('refundReason'), cell: (r) => t(`reasons.${r.reason}`) },
    {
      header: t('status'),
      cell: (r) => <StatusBadge status={r.current_status} resource='refund' />
    },
    { header: t('actions'), cell: (r) => <OrderButton id={r.order.id} label={t('openOrder')} /> }
  ];
  return (
    <ResourceTable
      queryKey={ORDER_KEYS[2]}
      rowKey={(r) => r.id}
      columns={columns}
      filters={[
        {
          name: 'reason',
          label: t('refundReason'),
          options: REASONS.map((value) => ({ value, label: t(`reasons.${value}`) }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/refunds/', { params: { query } }))
      }
    />
  );
}

export function OrdersScreen() {
  const t = useTranslations('orders');
  const can = useCan();
  return (
    <div className='grid gap-8'>
      <OrdersTable />
      {can('ledger.view') && (
        <section className='grid gap-3'>
          <h2 className='text-lg font-semibold'>{t('refundsTitle')}</h2>
          <RefundsTable />
        </section>
      )}
    </div>
  );
}
