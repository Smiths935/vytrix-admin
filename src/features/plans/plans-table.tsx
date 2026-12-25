'use client';
import { useTranslations } from 'next-intl';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Plan = components['schemas']['PlanAdmin'];
type PlanInput = components['schemas']['PlanAdminRequest'];

const KEY = ['admin', 'plans'] as const;

export function PlansTable() {
  const t = useTranslations('plans');
  const ts = useTranslations('status');
  const money = useMoney();
  const fields: RecordField[] = [
    { name: 'name', label: t('name'), type: 'text' },
    { name: 'price_xaf', label: t('price'), type: 'integer' },
    { name: 'duration_days', label: t('duration'), type: 'integer' },
    { name: 'max_shops', label: t('maxShops'), type: 'integer' },
    { name: 'max_active_products', label: t('maxProducts'), type: 'integer' },
    {
      name: 'status',
      label: t('status'),
      type: 'select',
      options: ['active', 'archived'].map((value) => ({ value, label: ts(value) }))
    }
  ];
  const columns: Column<Plan>[] = [
    { header: t('name'), cell: (p) => p.name },
    { header: t('price'), cell: (p) => (p.is_free ? t('free') : money(p.price_xaf ?? 0)) },
    { header: t('duration'), cell: (p) => p.duration_days },
    { header: t('maxShops'), cell: (p) => p.max_shops },
    { header: t('maxProducts'), cell: (p) => p.max_active_products },
    { header: t('status'), cell: (p) => <StatusBadge status={p.status} /> },
    {
      header: t('actions'),
      cell: (p) => (
        <div className='flex gap-2'>
          <RecordDialog<PlanInput>
            label={t('edit')}
            title={t('editTitle', { name: p.name })}
            // The free plan stays free: the API refuses any other price.
            fields={p.is_free ? fields.filter((f) => f.name !== 'price_xaf') : fields}
            initial={p}
            invalidate={[KEY]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/plans/{id}/', {
                  params: { path: { id: p.id } },
                  body
                })
              )
            }
          />
          {!p.is_free && (
            <DeleteButton
              name={p.name}
              invalidate={[KEY]}
              onDelete={async () =>
                unwrap(
                  await api.DELETE('/api/v1/admin/plans/{id}/', { params: { path: { id: p.id } } })
                )
              }
            />
          )}
        </div>
      )
    }
  ];
  return (
    <div className='grid gap-3'>
      <div className='flex justify-end'>
        <RecordDialog<PlanInput>
          label={t('add')}
          title={t('add')}
          fields={fields}
          initial={{ duration_days: 30, status: 'active' }}
          invalidate={[KEY]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/plans/', { body }))}
        />
      </div>
      <ResourceTable
        queryKey={KEY}
        rowKey={(p) => p.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/plans/', { params: { query: query as never } }))
        }
      />
    </div>
  );
}
