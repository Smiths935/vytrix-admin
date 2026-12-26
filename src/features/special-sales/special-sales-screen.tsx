'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type GroupBuy = components['schemas']['GroupBuy'];
type Auction = components['schemas']['Auction'];

const GROUP_BUYS_KEY = ['admin', 'group-buys'] as const;
const AUCTIONS_KEY = ['admin', 'auctions'] as const;

/** Elsewhere `open` means waiting for staff; an open sale is simply running. */
const shown = (status: string) => (status === 'open' ? 'in_progress' : status);

function useSaleTable() {
  const t = useTranslations('specialSales');
  const ts = useTranslations('status');
  const format = useFormatter();
  return {
    date: (iso: string) =>
      format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short' }),
    statusFilter: (statuses: string[]) => ({
      name: 'status',
      label: t('status'),
      options: statuses.map((value) => ({ value, label: ts(shown(value)) }))
    })
  };
}

function GroupBuys() {
  const t = useTranslations('specialSales');
  const money = useMoney();
  const { date, statusFilter } = useSaleTable();
  const columns: Column<GroupBuy>[] = [
    { header: t('product'), cell: (g) => g.title },
    { header: t('shop'), cell: (g) => g.shop_name },
    { header: t('normalPrice'), cell: (g) => money(g.price_xaf) },
    { header: t('groupPrice'), cell: (g) => money(g.group_price_xaf) },
    { header: t('joined'), cell: (g) => `${g.units_joined} / ${g.min_units}` },
    { header: t('endsAt'), cell: (g) => date(g.ends_at) },
    { header: t('status'), cell: (g) => <StatusBadge status={shown(g.current_status)} /> },
    {
      header: t('actions'),
      cell: (g) =>
        g.current_status === 'open' && (
          <ActionDialog
            label={t('cancel')}
            title={`${t('cancel')} · ${g.title}`}
            description={t('cancelGroupHelp')}
            destructive
            withReason
            invalidate={[GROUP_BUYS_KEY]}
            onConfirm={async (reason) =>
              unwrap(
                await api.POST('/api/v1/admin/group-buys/{id}/cancel/', {
                  params: { path: { id: g.id } },
                  body: { reason }
                })
              )
            }
          />
        )
    }
  ];
  return (
    <Section title={t('groupBuys')}>
      <ResourceTable
        queryKey={GROUP_BUYS_KEY}
        rowKey={(g) => g.id}
        columns={columns}
        filters={[statusFilter(['open', 'reached', 'fulfilled', 'failed', 'cancelled'])]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/group-buys/', { params: { query } }))
        }
      />
    </Section>
  );
}

function Auctions() {
  const t = useTranslations('specialSales');
  const money = useMoney();
  const { date, statusFilter } = useSaleTable();
  const columns: Column<Auction>[] = [
    { header: t('product'), cell: (a) => a.title },
    { header: t('shop'), cell: (a) => a.shop_name },
    { header: t('startPrice'), cell: (a) => money(a.start_price_xaf) },
    {
      header: t('currentBid'),
      cell: (a) => (a.current_bid_xaf === null ? '—' : money(a.current_bid_xaf))
    },
    { header: t('bids'), cell: (a) => a.bids_count },
    { header: t('endsAt'), cell: (a) => date(a.ends_at) },
    { header: t('status'), cell: (a) => <StatusBadge status={shown(a.current_status)} /> },
    {
      header: t('actions'),
      cell: (a) =>
        a.current_status === 'open' && (
          <ActionDialog
            label={t('cancel')}
            title={`${t('cancel')} · ${a.title}`}
            description={t('cancelAuctionHelp')}
            destructive
            withReason
            invalidate={[AUCTIONS_KEY]}
            onConfirm={async (reason) =>
              unwrap(
                await api.POST('/api/v1/admin/auctions/{id}/cancel/', {
                  params: { path: { id: a.id } },
                  body: { reason }
                })
              )
            }
          />
        )
    }
  ];
  return (
    <Section title={t('auctions')}>
      <ResourceTable
        queryKey={AUCTIONS_KEY}
        rowKey={(a) => a.id}
        columns={columns}
        filters={[statusFilter(['open', 'sold', 'unsold', 'cancelled'])]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/auctions/', { params: { query } }))
        }
      />
    </Section>
  );
}

export function SpecialSalesScreen() {
  return (
    <div className='grid gap-8'>
      <GroupBuys />
      <Auctions />
    </div>
  );
}
