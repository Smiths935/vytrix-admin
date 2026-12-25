'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Entry = components['schemas']['Audit'];

export function AuditTable() {
  const t = useTranslations('audit');
  const format = useFormatter();
  const columns: Column<Entry>[] = [
    {
      header: t('date'),
      cell: (e) =>
        format.dateTime(new Date(e.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('actor'), cell: (e) => e.actor_email ?? t('system') },
    { header: t('action'), cell: (e) => e.action },
    { header: t('entity'), cell: (e) => `${e.entity}${e.entity_id ? ` · ${e.entity_id}` : ''}` },
    { header: t('ip'), cell: (e) => e.ip || '—' }
  ];
  return (
    <ResourceTable
      queryKey={['admin', 'audit']}
      rowKey={(e) => e.id}
      columns={columns}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/audit/', { params: { query } }))
      }
    />
  );
}
