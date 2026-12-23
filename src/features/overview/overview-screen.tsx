'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCan } from '@/hooks/use-can';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';

/** Untyped object in the API schema (`DashboardView`). */
interface Dashboard {
  to_do: Record<string, number>;
  today: { orders: number; sales_xaf: number; refunded: number };
  escrow_xaf: number;
}

/** Queues with a screen, and the permission needed to work on them. */
const TODO = [
  { key: 'kyc', url: '/dashboard/kyc', permission: 'kyc.review' },
  { key: 'claims', url: '/dashboard/claims', permission: 'claim.decide' },
  { key: 'returns', url: '/dashboard/claims', permission: 'claim.decide' },
  { key: 'shipments', url: '/dashboard/shipments', permission: 'shipment.manage' },
  { key: 'inspections', url: '/dashboard/inspections', permission: 'shipment.manage' },
  { key: 'reports', url: '/dashboard/moderation', permission: 'catalog.moderate' },
  { key: 'review_reports', url: '/dashboard/moderation', permission: 'catalog.moderate' },
  { key: 'tickets', url: '/dashboard/tickets', permission: 'support.reply' },
  { key: 'withdrawals', url: '/dashboard/withdrawals', permission: 'payout.run' },
  { key: 'payouts_unknown', url: '/dashboard/withdrawals', permission: 'payout.run' }
] as const;

export function OverviewScreen() {
  const t = useTranslations('overview');
  const tt = useTranslations('table');
  const can = useCan();
  const money = useMoney();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => unwrap(await api.GET('/api/v1/admin/dashboard/')) as unknown as Dashboard
  });
  if (isLoading) return <p>{tt('loading')}</p>;
  if (isError || !data) return <p className='text-destructive'>{tt('error')}</p>;

  const today: [string, string | number][] = [
    [t('orders'), data.today.orders],
    [t('refunded'), data.today.refunded]
  ];
  if (can('ledger.view')) {
    today.push([t('sales'), money(data.today.sales_xaf)], [t('escrow'), money(data.escrow_xaf)]);
  }
  const queues = TODO.filter((q) => can(q.permission));

  return (
    <div className='grid gap-8'>
      {queues.length > 0 && (
        <section className='grid gap-3'>
          <h2 className='text-lg font-semibold'>{t('toDo')}</h2>
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {queues.map((q) => (
              <Link
                key={q.key}
                href={q.url}
                className='rounded-xl'
                aria-label={`${t(`queues.${q.key}`)} : ${data.to_do[q.key]}`}
              >
                <Card className='hover:bg-accent h-full transition-colors'>
                  <CardHeader>
                    <CardDescription>{t(`queues.${q.key}`)}</CardDescription>
                    <CardTitle className='text-3xl tabular-nums'>{data.to_do[q.key]}</CardTitle>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
      {can('order.view') && (
        <section className='grid gap-3'>
          <h2 className='text-lg font-semibold'>{t('today')}</h2>
          <Card>
            <CardContent className='grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
              {today.map(([label, value]) => (
                <div key={label}>
                  <p className='text-muted-foreground text-sm'>{label}</p>
                  <p className='text-2xl font-semibold tabular-nums'>{value}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
