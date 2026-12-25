'use client';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { useStaffAction } from '@/components/data/action-dialog';
import { Attachments } from '@/components/data/attachments';
import { Details, MessageThread } from '@/components/data/details';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { StatusHistory } from '@/components/data/status-history';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { OrderButton } from '@/features/orders/order-dialog';
import { useMoney } from '@/hooks/use-money';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { ReturnsTable } from './returns-table';

type Claim = components['schemas']['StaffClaim'];
type StaffReturn = components['schemas']['StaffReturn'];
type Outcome = components['schemas']['ClaimOutcomeEnum'];

const OUTCOMES: Outcome[] = [
  'full_refund',
  'partial_refund',
  'return',
  'replacement',
  'rejected',
  'other'
];
/** Outcomes where the agent sets the amount; the API computes or forbids it for the others. */
const WITH_AMOUNT: Outcome[] = ['partial_refund', 'return', 'other'];

function DecisionForm({ claim, onDone }: { claim: Claim; onDone: () => void }) {
  const t = useTranslations('claims');
  const [outcome, setOutcome] = useState<Outcome | ''>('');
  const [amount, setAmount] = useState('');
  const [reasoning, setReasoning] = useState('');
  const { run, busy } = useStaffAction([
    ['admin', 'claims'],
    ['admin', 'returns'],
    ['admin', 'order'],
    ['admin', 'orders'],
    ['admin', 'refunds']
  ]);
  const withAmount = outcome !== '' && WITH_AMOUNT.includes(outcome);
  // Partial needs an amount; an empty return means the full price of the items.
  const ready = outcome !== '' && reasoning.trim() && (outcome !== 'partial_refund' || amount);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (outcome === '') return;
    const ok = await run(async () =>
      unwrap(
        await api.POST('/api/v1/admin/claims/{id}/decide/', {
          params: { path: { id: claim.id } },
          body: {
            outcome,
            refund_amount_xaf: withAmount ? Number(amount || 0) : 0,
            reasoning: reasoning.trim()
          }
        })
      )
    );
    if (ok) onDone();
  }

  return (
    <form onSubmit={submit} className='grid gap-3 rounded-md border p-3'>
      <h3 className='font-medium'>{t('decision')}</h3>
      {claim.stage === 'seller_response' && (
        <p className='text-muted-foreground text-xs'>{t('earlyWarning')}</p>
      )}
      <div className='grid gap-2'>
        <Label htmlFor='claim-outcome'>{t('outcome')}</Label>
        <NativeSelect
          id='claim-outcome'
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as Outcome)}
        >
          <NativeSelectOption value=''>{t('chooseOutcome')}</NativeSelectOption>
          {OUTCOMES.map((o) => (
            <NativeSelectOption key={o} value={o}>
              {t(`outcomes.${o}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {withAmount && (
        <div className='grid gap-2'>
          <Label htmlFor='claim-amount'>{t('amount')}</Label>
          <Input
            id='claim-amount'
            inputMode='numeric'
            placeholder={outcome === 'return' ? t('fullByDefault') : undefined}
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
          />
        </div>
      )}
      <div className='grid gap-2'>
        <Label htmlFor='claim-reasoning'>{t('reasoning')}</Label>
        <Textarea
          id='claim-reasoning'
          value={reasoning}
          onChange={(e) => setReasoning(e.target.value)}
        />
      </div>
      <Button type='submit' disabled={busy || !ready}>
        {t('decide')}
      </Button>
    </form>
  );
}

function ClaimDialog({ claim, onClose }: { claim: Claim; onClose: () => void }) {
  const t = useTranslations('claims');
  const format = useFormatter();
  const money = useMoney();
  const returned = claim.return_request as Pick<StaffReturn, 'media'> | null;
  const date = (value: string) =>
    format.dateTime(new Date(value), { dateStyle: 'short', timeStyle: 'short' });
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('claimTitle', { number: claim.order_number })}</DialogTitle>
        </DialogHeader>
        <div>
          <OrderButton id={claim.order.id} label={t('openOrder')} />
        </div>
        <Details
          rows={[
            [
              t('reason'),
              t.has(`reasons.${claim.reason}`) ? t(`reasons.${claim.reason}`) : claim.reason
            ],
            [t('text'), claim.description || '—'],
            [t('stage'), t(`stages.${claim.stage ?? 'closed'}`)],
            [t('status'), <StatusBadge key='s' status={claim.current_status} resource='claim' />],
            ...(claim.decision_reasoning
              ? ([
                  [t('outcome'), claim.outcome ? t(`outcomes.${claim.outcome}`) : '—'],
                  [t('amount'), money(claim.refund_amount_xaf ?? 0)],
                  [t('reasoning'), claim.decision_reasoning]
                ] as [string, string][])
              : [])
          ]}
        />
        <Attachments files={claim.evidence} title={t('evidence')} />
        {claim.offers.length > 0 && (
          <>
            <h3 className='font-medium'>{t('offers')}</h3>
            <ul className='grid gap-2'>
              {claim.offers.map((o) => (
                <li key={o.id} className='rounded-md border p-3'>
                  {t(`outcomes.${o.outcome}`)} · {money(o.refund_amount_xaf ?? 0)}{' '}
                  <StatusBadge status={o.current_status} resource='claimoffer' />
                  {o.message && <p>{o.message}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
        {claim.messages.length > 0 && (
          <>
            <h3 className='font-medium'>{t('messages')}</h3>
            <MessageThread
              messages={claim.messages.map((m) => ({
                id: m.id,
                author: t(`authors.${m.author_role}`),
                body: m.body,
                date: date(m.created_at),
                staff: m.author_role === 'staff',
                attachments: m.attachments
              }))}
            />
          </>
        )}
        <Attachments files={returned?.media} title={t('returnPhotos')} />
        <StatusHistory resource='claim' id={claim.id} />
        {claim.current_status === 'open' && <DecisionForm claim={claim} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function ClaimsTable() {
  const t = useTranslations('claims');
  const format = useFormatter();
  const [current, setCurrent] = useState<Claim | null>(null);
  const columns: Column<Claim>[] = [
    {
      header: t('created'),
      cell: (c) =>
        format.dateTime(new Date(c.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('order'), cell: (c) => c.order_number },
    {
      header: t('reason'),
      cell: (c) => (t.has(`reasons.${c.reason}`) ? t(`reasons.${c.reason}`) : c.reason)
    },
    { header: t('stage'), cell: (c) => t(`stages.${c.stage ?? 'closed'}`) },
    {
      header: t('status'),
      cell: (c) => <StatusBadge status={c.current_status} resource='claim' />
    },
    {
      header: t('actions'),
      cell: (c) => (
        <Button size='sm' variant='outline' onClick={() => setCurrent(c)}>
          {t('open')}
        </Button>
      )
    }
  ];
  return (
    <>
      <ResourceTable
        queryKey={['admin', 'claims']}
        rowKey={(c) => c.id}
        columns={columns}
        filters={[
          {
            name: 'stage',
            label: t('stage'),
            initial: 'vytrix_review',
            options: (['vytrix_review', 'seller_response', 'closed'] as const).map((value) => ({
              value,
              label: t(`stages.${value}`)
            }))
          },
          {
            name: 'status',
            label: t('status'),
            options: useStatusOptions('claim', ['open', 'agreed', 'decided', 'cancelled'])
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/claims/', { params: { query } }))
        }
      />
      {current && <ClaimDialog claim={current} onClose={() => setCurrent(null)} />}
    </>
  );
}

export function ClaimsScreen() {
  const t = useTranslations('claims');
  return (
    <div className='grid gap-8'>
      <ClaimsTable />
      <section className='grid gap-3'>
        <h2 className='text-lg font-semibold'>{t('returnsTitle')}</h2>
        <ReturnsTable />
      </section>
    </div>
  );
}
