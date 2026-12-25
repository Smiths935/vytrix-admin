'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Details } from '@/components/data/details';
import { StatusBadge } from '@/components/data/status-badge';
import { StatusHistory } from '@/components/data/status-history';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useCan } from '@/hooks/use-can';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Order = components['schemas']['StaffOrder'];
type Reason = components['schemas']['RefundInputRequest']['reason'];
/** Snapshot taken when the order was placed; untyped in the API schema. */
type Address = Partial<
  Record<'city' | 'neighborhood' | 'landmark_text' | 'phone_contact', string | null>
>;

export const ORDER_KEYS = [
  ['admin', 'orders'],
  ['admin', 'order'],
  ['admin', 'refunds'],
  ['admin', 'shipments']
] as const;

function RefundAction({ order }: { order: Order }) {
  const t = useTranslations('orders');
  const money = useMoney();
  const [reason, setReason] = useState<Reason>('cancelled');
  return (
    <ActionDialog
      label={t('refund')}
      title={t('refundTitle', { number: order.number })}
      description={t('refundHelp', { amount: money(order.escrow_xaf ?? 0) })}
      destructive
      invalidate={ORDER_KEYS}
      onConfirm={async () =>
        unwrap(
          await api.POST('/api/v1/admin/orders/{id}/refund/', {
            params: { path: { id: order.id } },
            body: { reason }
          })
        )
      }
    >
      <div className='grid gap-2'>
        <Label htmlFor='refund-reason'>{t('refundReason')}</Label>
        <NativeSelect
          id='refund-reason'
          value={reason}
          onChange={(e) => setReason(e.target.value as Reason)}
        >
          <NativeSelectOption value='cancelled'>{t('reasons.cancelled')}</NativeSelectOption>
          <NativeSelectOption value='stock_out'>{t('reasons.stock_out')}</NativeSelectOption>
        </NativeSelect>
      </div>
    </ActionDialog>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const t = useTranslations('orders');
  const format = useFormatter();
  const money = useMoney();
  const can = useCan();
  const date = (value?: string | null) =>
    value ? format.dateTime(new Date(value), { dateStyle: 'short', timeStyle: 'short' }) : '—';
  const address = (order.address_snapshot ?? {}) as Address;
  // Same rule as the API: after delivery, money follows the claim instead.
  const refundable = ['confirmed', 'shipped'].includes(order.current_status ?? '');
  return (
    <>
      <Details
        rows={[
          [t('status'), <StatusBadge key='s' status={order.current_status} resource='order' />],
          [t('shop'), order.shop_name],
          [t('buyer'), order.buyer_email],
          [
            t('address'),
            [address.neighborhood, address.landmark_text, address.city, address.phone_contact]
              .filter(Boolean)
              .join(', ') || '—'
          ],
          [t('created'), date(order.created_at)],
          [t('shipBy'), date(order.ship_by)],
          [t('deliveredAt'), date(order.delivered_at)]
        ]}
      />
      <ul className='divide-y rounded-md border'>
        {order.items.map((item) => (
          <li key={item.id} className='flex justify-between gap-4 p-3'>
            <span>
              {item.qty} × {item.title_snapshot}
            </span>
            <span className='shrink-0'>{money(item.line_total_xaf)}</span>
          </li>
        ))}
      </ul>
      <Details
        rows={[
          [t('itemsTotal'), money(order.items_total_xaf)],
          [t('discount'), money(order.discount_xaf ?? 0)],
          [t('deliveryFee'), money(order.delivery_fee_xaf ?? 0)],
          [t('commission'), money(order.commission_xaf ?? 0)],
          [t('sellerNet'), money(order.seller_net_xaf ?? 0)],
          [t('escrow'), <strong key='e'>{money(order.escrow_xaf ?? 0)}</strong>]
        ]}
      />
      <StatusHistory resource='order' id={order.id} />
      {refundable && can('refund.approve') && (
        <div className='flex justify-end'>
          <RefundAction order={order} />
        </div>
      )}
    </>
  );
}

/** Opens the full order from anywhere an order id is known (claims, shipments, tickets...). */
export function OrderButton({ id, label }: { id: string; label?: string }) {
  const t = useTranslations('orders');
  const can = useCan();
  const [open, setOpen] = useState(false);
  const { data, isError } = useQuery({
    queryKey: ['admin', 'order', id],
    enabled: open,
    queryFn: async () =>
      unwrap(await api.GET('/api/v1/admin/orders/{id}/', { params: { path: { id } } }))
  });
  if (!can('order.view')) return null;
  return (
    <>
      <Button type='button' size='sm' variant='outline' onClick={() => setOpen(true)}>
        {label ?? t('open')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>{t('orderTitle', { number: data?.number ?? '…' })}</DialogTitle>
          </DialogHeader>
          {isError && <p className='text-destructive'>{t('loadError')}</p>}
          {data && <OrderDetails order={data} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
