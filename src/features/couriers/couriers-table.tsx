'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useCan } from '@/hooks/use-can';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Courier = components['schemas']['StaffCourier'];
type Partner = components['schemas']['Partner'];

const KEY = ['admin', 'couriers'] as const;
const ALL = { params: { query: { page: 1, page_size: 100 } } };

function ActivateAction({ courier, partners }: { courier: Courier; partners: Partner[] }) {
  const t = useTranslations('couriers');
  const [partner, setPartner] = useState(courier.partner ?? '');
  return (
    <ActionDialog
      label={t('activate')}
      title={t('activate')}
      description={`${courier.email}. ${t('activateHelp')}`}
      ready={partner !== ''}
      invalidate={[KEY]}
      onConfirm={async () =>
        unwrap(
          await api.POST('/api/v1/admin/couriers/{id}/activate/', {
            params: { path: { id: courier.user } },
            body: { partner }
          })
        )
      }
    >
      <div className='grid gap-2'>
        <Label htmlFor='courier-partner'>{t('partner')}</Label>
        <NativeSelect
          id='courier-partner'
          required
          value={partner}
          onChange={(e) => setPartner(e.target.value)}
        >
          <NativeSelectOption value=''>{t('choosePartner')}</NativeSelectOption>
          {partners
            .filter((p) => p.active)
            .map((p) => (
              <NativeSelectOption key={p.id} value={p.id}>
                {p.name}
              </NativeSelectOption>
            ))}
        </NativeSelect>
      </div>
    </ActionDialog>
  );
}

export function CouriersTable() {
  const t = useTranslations('couriers');
  const ts = useTranslations('status');
  const enabled = useCan()('partner.manage');
  const partners = useQuery({
    queryKey: ['admin', 'partners', 'all'],
    enabled,
    queryFn: async () => unwrap(await api.GET('/api/v1/admin/partners/', ALL)).results
  });
  const cities = useQuery({
    queryKey: ['admin', 'cities', 'all'],
    enabled,
    queryFn: async () => unwrap(await api.GET('/api/v1/admin/cities/', ALL)).results
  });

  const columns: Column<Courier>[] = [
    { header: t('email'), cell: (c) => c.email },
    { header: t('phone'), cell: (c) => c.phone || '—' },
    { header: t('role'), cell: (c) => t(`roles.${c.role}`) },
    { header: t('city'), cell: (c) => cities.data?.find((x) => x.id === c.home_city)?.name ?? '—' },
    {
      header: t('partner'),
      cell: (c) => partners.data?.find((x) => x.id === c.partner)?.name ?? '—'
    },
    { header: t('status'), cell: (c) => <StatusBadge status={c.current_status} /> },
    {
      header: t('actions'),
      cell: (c) => (
        <div className='flex flex-wrap gap-2'>
          {c.current_status !== 'active' && partners.data && (
            <ActivateAction courier={c} partners={partners.data} />
          )}
          {c.current_status !== 'suspended' && (
            <ActionDialog
              label={t('suspend')}
              title={t('suspend')}
              description={c.email}
              destructive
              withReason
              invalidate={[KEY]}
              onConfirm={async (reason) =>
                unwrap(
                  await api.POST('/api/v1/admin/couriers/{id}/suspend/', {
                    params: { path: { id: c.user } },
                    body: { reason }
                  })
                )
              }
            />
          )}
        </div>
      )
    }
  ];
  return (
    <ResourceTable
      queryKey={KEY}
      rowKey={(c) => c.user}
      columns={columns}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: ['pending', 'active', 'suspended'].map((value) => ({ value, label: ts(value) }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/couriers/', { params: { query } }))
      }
    />
  );
}
