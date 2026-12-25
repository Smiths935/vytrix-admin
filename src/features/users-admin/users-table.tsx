'use client';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { WalletButton } from '@/features/finance/wallet-button';
import { useCan } from '@/hooks/use-can';
import { useFeatures } from '@/hooks/use-features';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { PointsGiftButton } from './points-gift-button';

type User = components['schemas']['User'];
type Cause = components['schemas']['CauseEnum'];
/** `seller` is an untyped object in the API schema. */
type Seller = { status: string; kyc_tier: number; strikes: number } | null;

const KEYS = [['admin', 'users']] as const;
const CAUSES: Cause[] = ['stock_out', 'missed_deadline', 'claim_lost', 'fraud'];
const STATUSES = ['active', 'suspended', 'deleted'];

function AccountAction({ user }: { user: User }) {
  const t = useTranslations('users');
  if (user.current_status === 'deleted') return null;
  const suspend = user.current_status === 'active';
  return (
    <ActionDialog
      label={suspend ? t('suspend') : t('reactivate')}
      title={suspend ? t('suspendTitle') : t('reactivateTitle')}
      description={`${user.email}. ${suspend ? t('suspendHelp') : t('reactivateHelp')}`}
      destructive={suspend}
      withReason
      invalidate={KEYS}
      onConfirm={async (reason) =>
        unwrap(
          await api.POST('/api/v1/admin/users/{id}/status/', {
            params: { path: { id: user.id } },
            body: { status: suspend ? 'suspended' : 'active', reason }
          })
        )
      }
    />
  );
}

function SellerAction({ user, seller }: { user: User; seller: NonNullable<Seller> }) {
  const t = useTranslations('users');
  const suspend = seller.status === 'active';
  return (
    <ActionDialog
      label={suspend ? t('suspendSeller') : t('activateSeller')}
      title={suspend ? t('suspendSeller') : t('activateSeller')}
      description={`${user.email}. ${t('sellerHelp')}`}
      destructive={suspend}
      withReason
      invalidate={KEYS}
      onConfirm={async (reason) =>
        unwrap(
          await api.POST('/api/v1/admin/sellers/{id}/status/', {
            params: { path: { id: user.id } },
            body: { status: suspend ? 'suspended' : 'active', reason }
          })
        )
      }
    />
  );
}

function SanctionAction({ user }: { user: User }) {
  const t = useTranslations('users');
  const ts = useTranslations('sanctions');
  const [cause, setCause] = useState<Cause>('stock_out');
  return (
    <ActionDialog
      label={t('sanction')}
      title={t('sanction')}
      description={`${user.email}. ${t('sanctionHelp')}`}
      destructive
      invalidate={[...KEYS, ['admin', 'sanctions']]}
      onConfirm={async () =>
        unwrap(await api.POST('/api/v1/admin/sanctions/', { body: { seller: user.id, cause } }))
      }
    >
      <div className='grid gap-2'>
        <Label htmlFor='sanction-cause'>{ts('cause')}</Label>
        <NativeSelect
          id='sanction-cause'
          value={cause}
          onChange={(e) => setCause(e.target.value as Cause)}
        >
          {CAUSES.map((c) => (
            <NativeSelectOption key={c} value={c}>
              {ts(`causes.${c}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </ActionDialog>
  );
}

export function UsersTable() {
  const t = useTranslations('users');
  const can = useCan();
  const on = useFeatures();

  const format = useFormatter();
  const columns: Column<User>[] = [
    { header: t('email'), cell: (u) => u.email },
    { header: t('name'), cell: (u) => u.full_name || '—' },
    { header: t('phone'), cell: (u) => u.phone || '—' },
    { header: t('status'), cell: (u) => <StatusBadge status={u.current_status} resource='user' /> },
    {
      header: t('seller'),
      cell: (u) => {
        const seller = u.seller as Seller;
        return seller ? (
          <span className='flex items-center gap-2'>
            <StatusBadge status={seller.status} />
            <span className='text-muted-foreground text-xs'>
              {on('sanctions')
                ? t('sellerInfo', { tier: seller.kyc_tier, strikes: seller.strikes })
                : t('sellerTier', { tier: seller.kyc_tier })}
            </span>
          </span>
        ) : (
          '—'
        );
      }
    },
    {
      header: t('created'),
      cell: (u) => format.dateTime(new Date(u.created_at), { dateStyle: 'short' })
    },
    {
      header: t('actions'),
      cell: (u) => {
        const seller = u.seller as Seller;
        return (
          <div className='flex flex-wrap gap-2'>
            <WalletButton user={u.id} email={u.email} />
            {on('points') && can('refund.approve') && (
              <PointsGiftButton user={u.id} email={u.email} />
            )}
            {can('user.suspend') && <AccountAction user={u} />}
            {can('user.suspend') && seller && <SellerAction user={u} seller={seller} />}
            {on('sanctions') && can('sanction.apply') && seller && <SanctionAction user={u} />}
          </div>
        );
      }
    }
  ];

  return (
    <ResourceTable
      queryKey={KEYS[0]}
      rowKey={(u) => u.id}
      columns={columns}
      searchLabel={t('search')}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: useStatusOptions('user', STATUSES)
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/users/', { params: { query } }))
      }
    />
  );
}
