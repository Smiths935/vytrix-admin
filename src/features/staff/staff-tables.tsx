'use client';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { api } from '@/lib/api/client';
import { unwrapPage } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Member = components['schemas']['StaffMember'];
type Role = components['schemas']['Role'];

export function StaffTable() {
  const t = useTranslations('staff');
  const columns: Column<Member>[] = [
    { header: t('email'), cell: (m) => m.email },
    { header: t('role'), cell: (m) => m.role_name },
    {
      header: t('twoFactor'),
      cell: (m) => (
        <Badge variant={m.totp_enrolled ? 'secondary' : 'outline'}>
          {m.totp_enrolled ? t('enrolled') : t('notEnrolled')}
        </Badge>
      )
    },
    {
      header: t('status'),
      cell: (m) => (
        <Badge variant={m.is_active ? 'secondary' : 'destructive'}>
          {m.is_active ? t('active') : t('inactive')}
        </Badge>
      )
    }
  ];
  return (
    <ResourceTable
      queryKey={['admin', 'staff']}
      rowKey={(m) => m.user}
      columns={columns}
      fetchPage={async (page, page_size) =>
        unwrapPage(
          await api.GET('/api/v1/admin/staff/', { params: { query: { page, page_size } } })
        )
      }
    />
  );
}

export function RolesTable() {
  const t = useTranslations('staff');
  const columns: Column<Role>[] = [
    { header: t('roleName'), cell: (r) => r.name },
    { header: t('roleDescription'), cell: (r) => r.description || '—' },
    { header: t('permissions'), cell: (r) => r.permissions.length },
    { header: t('members'), cell: (r) => r.members },
    {
      header: t('type'),
      cell: (r) => <Badge variant='outline'>{r.is_system ? t('system') : t('custom')}</Badge>
    }
  ];
  return (
    <ResourceTable
      queryKey={['admin', 'roles']}
      rowKey={(r) => r.id}
      columns={columns}
      fetchPage={async (page, page_size) =>
        unwrapPage(
          await api.GET('/api/v1/admin/roles/', { params: { query: { page, page_size } } })
        )
      }
    />
  );
}
