'use client';
import { useTranslations } from 'next-intl';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { api } from '@/lib/api/client';
import { unwrapPage } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Entry = components['schemas']['Audit'];

export function AuditTable() {
  const t = useTranslations('audit');
  const columns: Column<Entry>[] = [
    { header: t('date'), cell: (e) => new Date(e.created_at).toLocaleString() },
    { header: t('actor'), cell: (e) => e.actor_email },
    { header: t('action'), cell: (e) => e.action },
    { header: t('entity'), cell: (e) => `${e.entity}${e.entity_id ? ` · ${e.entity_id}` : ''}` },
    { header: t('ip'), cell: (e) => e.ip || '—' }
  ];
  return (
    <ResourceTable
      queryKey={['admin', 'audit']}
      rowKey={(e) => e.id}
      columns={columns}
      fetchPage={async (page, page_size) =>
        unwrapPage(
          await api.GET('/api/v1/admin/audit/', { params: { query: { page, page_size } } })
        )
      }
    />
  );
}
