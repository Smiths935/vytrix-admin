'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { WalletButton } from '@/features/finance/wallet-button';
import { SanctionButton } from '@/features/sanctions/sanction-button';
import { useCan } from '@/hooks/use-can';
import { useFeatures } from '@/hooks/use-features';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { PointsGiftButton } from './points-gift-button';

type User = components['schemas']['User'];
type Seller = components['schemas']['UserSeller'];

const KEYS = [['admin', 'users']] as const;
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

function SellerAction({ user, seller }: { user: User; seller: Seller }) {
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
        const seller = u.seller;
        return seller ? (
          <span className='flex items-center gap-2'>
            <StatusBadge status={seller.status} resource='sellerprofile' />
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
        const seller = u.seller;
        return (
          <div className='flex flex-wrap gap-2'>
            <WalletButton user={u.id} email={u.email} />
            {on('points') && can('refund.approve') && (
              <PointsGiftButton user={u.id} email={u.email} />
            )}
            {can('user.suspend') && <AccountAction user={u} />}
            {can('user.suspend') && seller && <SellerAction user={u} seller={seller} />}
            {on('sanctions') && can('sanction.apply') && seller && (
              <SanctionButton user={u.id} email={u.email} />
            )}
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
