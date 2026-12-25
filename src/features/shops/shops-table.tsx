'use client';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Shop = components['schemas']['Shop'];

const KEY = ['admin', 'shops'] as const;

export function ShopsTable() {
  const t = useTranslations('shops');
  const columns: Column<Shop>[] = [
    { header: t('name'), cell: (s) => s.name },
    { header: t('city'), cell: (s) => s.city_name },
    { header: t('phone'), cell: (s) => s.phone || '—' },
    {
      header: t('rating'),
      cell: (s) => (s.rating_avg ? `${s.rating_avg} (${s.rating_count})` : '—')
    },
    { header: t('status'), cell: (s) => <StatusBadge status={s.current_status} resource='shop' /> },
    {
      header: t('actions'),
      cell: (s) => {
        const suspend = s.current_status !== 'suspended';
        return (
          <ActionDialog
            label={suspend ? t('suspend') : t('restore')}
            title={suspend ? t('suspend') : t('restore')}
            description={s.name}
            destructive={suspend}
            withReason
            invalidate={[KEY]}
            onConfirm={async (reason) =>
              unwrap(
                await api.POST('/api/v1/admin/shops/{id}/moderation/', {
                  params: { path: { id: s.id } },
                  body: { suspend, reason }
                })
              )
            }
          />
        );
      }
    }
  ];
  return (
    <ResourceTable
      queryKey={KEY}
      rowKey={(s) => s.id}
      columns={columns}
      searchLabel={t('search')}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: useStatusOptions('shop', ['active', 'hidden', 'suspended'])
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/shops/', { params: { query } }))
      }
    />
  );
}
