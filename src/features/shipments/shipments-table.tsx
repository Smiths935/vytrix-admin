'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog, useStaffAction } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { FileViewer } from '@/components/data/file-viewer';
import { StatusBadge } from '@/components/data/status-badge';
import { StatusHistory } from '@/components/data/status-history';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { ORDER_KEYS, OrderButton } from '@/features/orders/order-dialog';
import { useCan } from '@/hooks/use-can';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap, type ListQuery } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Shipment = components['schemas']['StaffShipment'];
type Leg = components['schemas']['StaffLeg'];
type Courier = components['schemas']['StaffCourier'];

const STATUSES = [
  'awaiting_pickup',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'at_pickup_point',
  'delivered',
  'failed',
  'returned',
  'cancelled'
];

function AssignForm({
  leg,
  couriers,
  onAssigned
}: {
  leg: Leg;
  couriers: Courier[];
  onAssigned: (shipment: Shipment) => void;
}) {
  const t = useTranslations('shipments');
  const [courier, setCourier] = useState('');
  const { run, busy } = useStaffAction([ORDER_KEYS[3]]);
  const role = leg.kind === 'intercity' ? 'intercity_driver' : 'local_rider';

  async function assign() {
    await run(async () =>
      onAssigned(
        unwrap(
          await api.POST('/api/v1/admin/legs/{id}/assign/', {
            params: { path: { id: leg.id } },
            body: { courier }
          })
        )
      )
    );
  }

  return (
    <div className='mt-2 flex flex-wrap gap-2'>
      <NativeSelect
        aria-label={t('courier')}
        value={courier}
        onChange={(e) => setCourier(e.target.value)}
      >
        <NativeSelectOption value=''>{t('chooseCourier')}</NativeSelectOption>
        {couriers
          .filter((c) => c.role === role)
          .map((c) => (
            <NativeSelectOption key={c.id} value={c.user.id}>
              {c.name || c.email}
            </NativeSelectOption>
          ))}
      </NativeSelect>
      <Button size='sm' disabled={!courier || busy} onClick={assign}>
        {leg.current_status === 'assigned' ? t('reassign') : t('assign')}
      </Button>
    </div>
  );
}

function IncidentAction({
  shipment,
  decision,
  onDone
}: {
  shipment: Shipment;
  decision: 'retry' | 'return';
  onDone: (shipment: Shipment) => void;
}) {
  const t = useTranslations('shipments');
  return (
    <ActionDialog
      label={t(decision)}
      title={t(decision)}
      description={t(`${decision}Help`)}
      destructive={decision === 'return'}
      withReason={decision === 'return'}
      invalidate={ORDER_KEYS}
      onConfirm={async (comment) =>
        onDone(
          unwrap(
            await api.POST('/api/v1/admin/shipments/{id}/incident/', {
              params: { path: { id: shipment.id } },
              body: { decision, comment }
            })
          )
        )
      }
    />
  );
}

function ShipmentDialog({ initial, onClose }: { initial: Shipment; onClose: () => void }) {
  const t = useTranslations('shipments');
  const format = useFormatter();
  const can = useCan();
  const [shipment, setShipment] = useState(initial);
  // `photo_file` is sent by vytrix-api since 2026-12-26.
  const failures: (components['schemas']['DeliveryFailure'] & { photo_file?: string | null })[] =
    shipment.failures;
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short' });
  const couriers = useQuery({
    queryKey: ['admin', 'couriers', 'active'],
    enabled: can('courier.manage'),
    queryFn: async () => {
      const query: ListQuery = { page: 1, page_size: 100, status: 'active' };
      return unwrap(await api.GET('/api/v1/admin/couriers/', { params: { query } })).results;
    }
  });

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('shipmentTitle', { number: shipment.order_number })}</DialogTitle>
          <DialogDescription>
            {shipment.shop_name} → {shipment.buyer_email}
          </DialogDescription>
        </DialogHeader>
        <div className='flex flex-wrap items-center gap-2'>
          <StatusBadge status={shipment.current_status} resource='shipment' />
          <OrderButton id={shipment.order.id} label={t('openOrder')} />
          {shipment.current_status === 'failed' && (
            <>
              <IncidentAction shipment={shipment} decision='retry' onDone={setShipment} />
              <IncidentAction shipment={shipment} decision='return' onDone={setShipment} />
            </>
          )}
        </div>
        {failures.length > 0 && (
          <>
            <h3 className='font-medium'>{t('failures')}</h3>
            <ul className='grid gap-1'>
              {failures.map((f) => (
                <li key={f.at}>
                  {date(f.at)} · {[f.reason, f.details].filter(Boolean).join(' · ') || '—'}
                  {f.photo_file && (
                    <div className='mt-1'>
                      <FileViewer name={t('failurePhoto')} path={f.photo_file} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        {shipment.proof_file && <FileViewer name={t('proof')} path={shipment.proof_file} />}
        <h3 className='font-medium'>{t('legs')}</h3>
        <ol className='grid gap-2'>
          {shipment.legs.map((leg) => (
            <li key={leg.id} className='rounded-md border p-3'>
              <div className='flex items-center justify-between gap-2'>
                <span>
                  {t(`kinds.${leg.kind}`)} · {leg.from_city.name}
                  {leg.to_city.id !== leg.from_city.id && ` → ${leg.to_city.name}`}
                </span>
                <StatusBadge status={leg.current_status} resource='shipmentleg' />
              </div>
              {leg.courier && (
                <p className='text-muted-foreground'>
                  {[leg.courier.name, leg.courier.phone].filter(Boolean).join(' · ')}
                </p>
              )}
              {couriers.data && ['pending', 'assigned'].includes(leg.current_status ?? '') && (
                <AssignForm leg={leg} couriers={couriers.data} onAssigned={setShipment} />
              )}
            </li>
          ))}
        </ol>
        <h3 className='font-medium'>{t('events')}</h3>
        <ul className='text-muted-foreground grid gap-1'>
          {shipment.events
            // GPS points are too many to read; the steps are what matters here.
            .filter((e) => e.type !== 'position')
            .map((e) => (
              <li key={`${e.type}-${e.created_at}`}>
                {date(e.created_at)} ·{' '}
                {t.has(`eventTypes.${e.type}`) ? t(`eventTypes.${e.type}`) : e.type}
              </li>
            ))}
        </ul>
        <StatusHistory resource='shipment' id={shipment.id} />
      </DialogContent>
    </Dialog>
  );
}

export function ShipmentsTable() {
  const t = useTranslations('shipments');
  const [current, setCurrent] = useState<Shipment | null>(null);
  const columns: Column<Shipment>[] = [
    { header: t('order'), cell: (s) => s.order_number },
    { header: t('shop'), cell: (s) => s.shop_name },
    {
      header: t('route'),
      cell: (s) => {
        const from = s.legs[0]?.from_city.name ?? '—';
        const to = s.legs.at(-1)?.to_city.name ?? from;
        return from === to ? from : `${from} → ${to}`;
      }
    },
    {
      header: t('toAssign'),
      cell: (s) =>
        ['delivered', 'returned', 'cancelled'].includes(s.current_status ?? '')
          ? '—'
          : s.legs.filter((leg) => leg.current_status === 'pending').length
    },
    { header: t('ready'), cell: (s) => (s.ready_at ? t('yes') : t('no')) },
    {
      header: t('status'),
      cell: (s) => <StatusBadge status={s.current_status} resource='shipment' />
    },
    {
      header: t('actions'),
      cell: (s) => (
        <div className='flex gap-2'>
          <Button size='sm' variant='outline' onClick={() => setCurrent(s)}>
            {t('open')}
          </Button>
          <OrderButton id={s.order.id} label={t('openOrder')} />
        </div>
      )
    }
  ];
  return (
    <>
      <ResourceTable
        queryKey={ORDER_KEYS[3]}
        rowKey={(s) => s.id}
        columns={columns}
        filters={[
          {
            name: 'status',
            label: t('status'),
            options: useStatusOptions('shipment', STATUSES)
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/shipments/', { params: { query } }))
        }
      />
      {current && <ShipmentDialog initial={current} onClose={() => setCurrent(null)} />}
    </>
  );
}
