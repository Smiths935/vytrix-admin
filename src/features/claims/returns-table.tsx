'use client';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Attachments } from '@/components/data/attachments';
import { Details } from '@/components/data/details';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { StatusHistory } from '@/components/data/status-history';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OrderButton } from '@/features/orders/order-dialog';
import { useMoney } from '@/hooks/use-money';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Return = components['schemas']['StaffReturn'];

const STATUSES = ['awaiting_shipment', 'shipped', 'contested', 'completed', 'expired', 'resolved'];

function ResolveAction({ item }: { item: Return }) {
  const t = useTranslations('claims');
  const [amount, setAmount] = useState(String(item.refund_amount_xaf ?? 0));
  return (
    <ActionDialog
      label={t('resolveReturn')}
      title={t('resolveReturn')}
      description={t('resolveHelp')}
      destructive
      withReason
      ready={/^\d+$/.test(amount)}
      invalidate={[
        ['admin', 'returns'],
        ['admin', 'claims'],
        ['admin', 'order']
      ]}
      onConfirm={async (reasoning) =>
        unwrap(
          await api.POST('/api/v1/admin/returns/{id}/resolve/', {
            params: { path: { id: item.id } },
            body: { refund_amount_xaf: Number(amount), reasoning }
          })
        )
      }
    >
      <div className='grid gap-2'>
        <Label htmlFor='return-amount'>{t('amount')}</Label>
        <Input
          id='return-amount'
          inputMode='numeric'
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
        />
      </div>
    </ActionDialog>
  );
}

function ReturnDialog({ item, onClose }: { item: Return; onClose: () => void }) {
  const t = useTranslations('claims');
  const money = useMoney();
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('returnTitle', { number: item.order_number })}</DialogTitle>
        </DialogHeader>
        <div>
          <OrderButton id={item.order.id} label={t('openOrder')} />
        </div>
        <Details
          rows={[
            [t('kind'), t(`outcomes.${item.kind}`)],
            [t('amount'), money(item.refund_amount_xaf ?? 0)],
            [t('tracking'), item.tracking_note || '—'],
            [t('contest'), item.contest_reason || '—'],
            [
              t('status'),
              <StatusBadge key='s' status={item.current_status} resource='returnrequest' />
            ]
          ]}
        />
        {item.media.length > 0 ? (
          <Attachments files={item.media} title={t('returnPhotos')} />
        ) : (
          <p className='text-muted-foreground'>{t('noPhotos')}</p>
        )}
        <StatusHistory resource='returnrequest' id={item.id} />
      </DialogContent>
    </Dialog>
  );
}

export function ReturnsTable() {
  const t = useTranslations('claims');
  const format = useFormatter();
  const money = useMoney();
  const [current, setCurrent] = useState<Return | null>(null);
  const columns: Column<Return>[] = [
    { header: t('order'), cell: (r) => r.order_number },
    { header: t('kind'), cell: (r) => t(`outcomes.${r.kind}`) },
    { header: t('amount'), cell: (r) => money(r.refund_amount_xaf ?? 0) },
    {
      header: t('shipDeadline'),
      cell: (r) =>
        format.dateTime(new Date(r.ship_deadline), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('tracking'), cell: (r) => r.tracking_note || '—' },
    { header: t('contest'), cell: (r) => r.contest_reason || '—' },
    {
      header: t('status'),
      cell: (r) => <StatusBadge status={r.current_status} resource='returnrequest' />
    },
    {
      header: t('actions'),
      cell: (r) => (
        <div className='flex flex-wrap gap-2'>
          <Button size='sm' variant='outline' onClick={() => setCurrent(r)}>
            {t('open')}
          </Button>
          {['awaiting_shipment', 'shipped', 'contested'].includes(r.current_status ?? '') && (
            <ResolveAction item={r} />
          )}
        </div>
      )
    }
  ];
  return (
    <>
      <ResourceTable
        queryKey={['admin', 'returns']}
        rowKey={(r) => r.id}
        columns={columns}
        filters={[
          {
            name: 'status',
            label: t('status'),
            options: useStatusOptions('returnrequest', STATUSES)
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/returns/', { params: { query } }))
        }
      />
      {current && <ReturnDialog item={current} onClose={() => setCurrent(null)} />}
    </>
  );
}
