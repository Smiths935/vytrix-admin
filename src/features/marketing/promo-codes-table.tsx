'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type PromoCode = components['schemas']['PromoCode'];
type Input = components['schemas']['PromoCodeRequest'];

const KEY = ['admin', 'promo-codes'] as const;

function statusOf(code: PromoCode) {
  if (!code.is_active) return 'inactive';
  if (new Date(code.ends_at) <= new Date()) return 'expired';
  return new Date(code.starts_at) > new Date() ? 'scheduled' : 'active';
}

export function PromoCodesTable() {
  const t = useTranslations('promoCodes');
  const money = useMoney();
  const format = useFormatter();
  const fields: RecordField[] = [
    { name: 'code', label: t('code'), type: 'text', hint: t('codeHint'), maxLength: 30 },
    {
      name: 'kind',
      label: t('kind'),
      type: 'select',
      options: (['percent', 'fixed'] as const).map((value) => ({
        value,
        label: t(`kinds.${value}`)
      }))
    },
    { name: 'value', label: t('value'), type: 'integer', hint: t('valueHint') },
    { name: 'min_order_xaf', label: t('minOrder'), type: 'integer' },
    {
      name: 'max_discount_xaf',
      label: t('maxDiscount'),
      type: 'integer',
      optional: true,
      hint: t('emptyMeansNoLimit')
    },
    {
      name: 'usage_limit_total',
      label: t('usageTotal'),
      type: 'integer',
      optional: true,
      hint: t('emptyMeansNoLimit')
    },
    {
      name: 'usage_limit_per_user',
      label: t('usagePerUser'),
      type: 'integer',
      optional: true,
      hint: t('emptyMeansNoLimit')
    },
    { name: 'starts_at', label: t('startsAt'), type: 'datetime' },
    { name: 'ends_at', label: t('endsAt'), type: 'datetime' },
    { name: 'is_active', label: t('active'), type: 'switch' }
  ];
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short' });
  const columns: Column<PromoCode>[] = [
    { header: t('code'), cell: (c) => <span className='font-medium'>{c.code}</span> },
    {
      header: t('discount'),
      cell: (c) => (c.kind === 'percent' ? `${c.value} %` : money(c.value))
    },
    { header: t('minOrder'), cell: (c) => (c.min_order_xaf ? money(c.min_order_xaf) : '—') },
    { header: t('period'), cell: (c) => `${date(c.starts_at)} – ${date(c.ends_at)}` },
    { header: t('status'), cell: (c) => <StatusBadge status={statusOf(c)} /> },
    {
      header: t('actions'),
      cell: (c) => (
        <div className='flex gap-2'>
          <RecordDialog<Input>
            label={t('edit')}
            title={`${t('edit')} · ${c.code}`}
            fields={fields}
            initial={c}
            invalidate={[KEY]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/promo-codes/{id}/', {
                  params: { path: { id: c.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={c.code}
            invalidate={[KEY]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/promo-codes/{id}/', {
                  params: { path: { id: c.id } }
                })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <div className='grid gap-4'>
      <div>
        <RecordDialog<Input>
          label={t('create')}
          title={t('create')}
          fields={fields}
          initial={{ min_order_xaf: 0, usage_limit_per_user: 1, is_active: true }}
          invalidate={[KEY]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/promo-codes/', { body }))}
        />
      </div>
      <ResourceTable
        queryKey={KEY}
        rowKey={(c) => c.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/promo-codes/', { params: { query } }))
        }
      />
    </div>
  );
}
