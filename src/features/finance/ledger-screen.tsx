'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { useCan } from '@/hooks/use-can';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { ApiError, unwrap } from '@/lib/api/page';

const KEY = ['admin', 'ledger'] as const;

/** Untyped object in the API schema (`LedgerSummaryView`). */
interface Summary {
  accounts: Record<string, number>;
  controls: {
    wallet_gaps: number;
    unbalanced: number;
    stuck_escrow: number;
    points_gaps: number;
    provider_ok: boolean;
    /** Missing when the payment provider could not be reached. */
    provider_gap_xaf?: number;
  };
}

const GROUPS = {
  held: [
    'pawapay_wallet',
    'wallet_available',
    'escrow',
    'withdrawal_in_progress',
    'rider_payable',
    'delivery_payable',
    'points_liability',
    'seller_debt',
    'refund_reserve',
    'platform_funds',
    'paid_out'
  ],
  revenue: [
    'commission_revenue',
    'subscription_revenue',
    'service_fee_revenue',
    'delivery_revenue',
    'advertising_revenue',
    'inspection_revenue'
  ],
  costs: ['provider_fees', 'promotion_cost']
} as const;
const CHECKS = ['wallet_gaps', 'unbalanced', 'stuck_escrow', 'points_gaps'] as const;

function AlignAction({ gap }: { gap: number }) {
  const t = useTranslations('ledger');
  const money = useMoney();
  const [confirmed, setConfirmed] = useState(false);
  return (
    <ActionDialog
      label={t('align')}
      title={t('align')}
      description={t('alignHelp', { amount: money(gap) })}
      destructive
      withReason
      ready={confirmed}
      onOpen={() => setConfirmed(false)}
      invalidate={[KEY]}
      onConfirm={async (reason) =>
        unwrap(await api.POST('/api/v1/admin/ledger/align/', { body: { reason, confirm: true } }))
      }
    >
      <div className='flex items-center gap-2'>
        <Checkbox
          id='align-confirm'
          checked={confirmed}
          onCheckedChange={(checked) => setConfirmed(checked === true)}
        />
        <Label htmlFor='align-confirm'>{t('alignConfirm')}</Label>
      </div>
    </ActionDialog>
  );
}

export function LedgerScreen() {
  const t = useTranslations('ledger');
  const tt = useTranslations('table');
  const can = useCan();
  const money = useMoney();
  const { data, isLoading, error, isFetching, refetch } = useQuery({
    queryKey: KEY,
    queryFn: async () => unwrap(await api.GET('/api/v1/admin/ledger/')) as unknown as Summary
  });
  if (isLoading) return <p>{tt('loading')}</p>;
  if (!data) {
    const forbidden = error instanceof ApiError && error.status === 403;
    return <p className='text-destructive'>{forbidden ? tt('forbidden') : tt('error')}</p>;
  }
  const { accounts, controls } = data;
  const gap = controls.provider_gap_xaf;

  return (
    <div className='grid gap-8'>
      <section className='grid gap-3'>
        <div className='flex items-center justify-between gap-2'>
          <h2 className='text-lg font-semibold'>{t('controls')}</h2>
          <Button size='sm' variant='outline' disabled={isFetching} onClick={() => refetch()}>
            {t('refresh')}
          </Button>
        </div>
        <div className='rounded-md border'>
          <Table>
            <TableBody>
              {CHECKS.map((name) => (
                <TableRow key={name}>
                  <TableCell className='whitespace-normal'>{t(`checks.${name}`)}</TableCell>
                  <TableCell className='text-right'>
                    <Badge variant={controls[name] ? 'destructive' : 'secondary'}>
                      {controls[name] ? t('gaps', { count: controls[name] }) : t('ok')}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className='whitespace-normal'>{t('checks.provider')}</TableCell>
                <TableCell className='text-right'>
                  <Badge variant={controls.provider_ok ? 'secondary' : 'destructive'}>
                    {gap === undefined
                      ? t('unreachable')
                      : controls.provider_ok
                        ? t('ok')
                        : t('gap', { amount: money(gap) })}
                  </Badge>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        {can('ledger.adjust') && !!gap && (
          <div className='flex justify-end'>
            <AlignAction gap={gap} />
          </div>
        )}
      </section>
      {(['held', 'revenue', 'costs'] as const).map((group) => (
        <section key={group} className='grid gap-3'>
          <h2 className='text-lg font-semibold'>{t(`groups.${group}`)}</h2>
          <div className='rounded-md border'>
            <Table>
              <TableBody>
                {GROUPS[group].map((kind) => (
                  <TableRow key={kind}>
                    <TableCell className='whitespace-normal'>{t(`accounts.${kind}`)}</TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {money(accounts[kind] ?? 0)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}
    </div>
  );
}
