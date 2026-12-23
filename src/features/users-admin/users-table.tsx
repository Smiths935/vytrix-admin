'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { api } from '@/lib/api/client';
import { unwrapPage } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type User = components['schemas']['User'];

export function UsersTable() {
  const t = useTranslations('users');
  const qc = useQueryClient();

  async function changeStatus(user: User, status: 'active' | 'suspended') {
    const reason = window.prompt(t('reasonPrompt'));
    if (!reason) return;
    const { error } = await api.POST('/api/v1/admin/users/{id}/status/', {
      params: { path: { id: user.id } },
      body: { status, reason }
    });
    if (error) toast.error(t('actionError'));
    else {
      toast.success(t('actionDone'));
      await qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    }
  }

  const columns: Column<User>[] = [
    { header: t('email'), cell: (u) => u.email },
    { header: t('name'), cell: (u) => u.full_name || '—' },
    { header: t('phone'), cell: (u) => u.phone || '—' },
    {
      header: t('status'),
      cell: (u) => (
        <Badge variant={u.current_status === 'active' ? 'secondary' : 'destructive'}>
          {u.current_status}
        </Badge>
      )
    },
    { header: t('created'), cell: (u) => new Date(u.created_at).toLocaleDateString() },
    {
      header: t('actions'),
      cell: (u) =>
        u.current_status === 'active' ? (
          <Button size='sm' variant='outline' onClick={() => changeStatus(u, 'suspended')}>
            {t('suspend')}
          </Button>
        ) : u.current_status === 'suspended' ? (
          <Button size='sm' variant='outline' onClick={() => changeStatus(u, 'active')}>
            {t('reactivate')}
          </Button>
        ) : null
    }
  ];

  return (
    <ResourceTable
      queryKey={['admin', 'users']}
      rowKey={(u) => u.id}
      columns={columns}
      fetchPage={async (page, page_size) =>
        unwrapPage(
          await api.GET('/api/v1/admin/users/', { params: { query: { page, page_size } } })
        )
      }
    />
  );
}
