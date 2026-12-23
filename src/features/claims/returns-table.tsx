'use client';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Return = components['schemas']['Return'];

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

export function ReturnsTable() {
  const t = useTranslations('claims');
  const ts = useTranslations('status');
  const format = useFormatter();
  const money = useMoney();
  const columns: Column<Return>[] = [
    { header: t('kind'), cell: (r) => t(`outcomes.${r.kind}`) },
    { header: t('amount'), cell: (r) => money(r.refund_amount_xaf ?? 0) },
    {
      header: t('shipDeadline'),
      cell: (r) =>
        format.dateTime(new Date(r.ship_deadline), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('tracking'), cell: (r) => r.tracking_note || '—' },
    { header: t('contest'), cell: (r) => r.contest_reason || '—' },
    { header: t('status'), cell: (r) => <StatusBadge status={r.current_status} /> },
    {
      header: t('actions'),
      cell: (r) =>
        ['awaiting_shipment', 'shipped', 'contested'].includes(r.current_status ?? '') && (
          <ResolveAction item={r} />
        )
    }
  ];
  return (
    <ResourceTable
      queryKey={['admin', 'returns']}
      rowKey={(r) => r.id}
      columns={columns}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: STATUSES.map((value) => ({ value, label: ts(value) }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/returns/', { params: { query } }))
      }
    />
  );
}
