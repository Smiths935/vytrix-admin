'use client';
import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { useStaffAction } from '@/components/data/action-dialog';
import { Details } from '@/components/data/details';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/hooks/use-can';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { DocumentViewer } from './document-viewer';

type Submission = components['schemas']['StaffKyc'];
type Decision = components['schemas']['KycDecisionRequest']['decision'];

const KEY = ['admin', 'kyc'] as const;
const STATUSES = ['submitted', 'under_review', 'approved', 'rejected', 'resubmission_required'];

function ReviewDialog({ item, onClose }: { item: Submission; onClose: () => void }) {
  const t = useTranslations('kyc');
  const can = useCan();
  const [reason, setReason] = useState('');
  const { run, busy } = useStaffAction([KEY, ['admin', 'users']]);
  const open = item.current_status === 'submitted' || item.current_status === 'under_review';

  async function decide(decision: Decision) {
    const ok = await run(async () =>
      unwrap(
        await api.POST('/api/v1/admin/kyc/{id}/decision/', {
          params: { path: { id: item.id } },
          body: { decision, reason: reason.trim() }
        })
      )
    );
    if (ok) onClose();
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('reviewTitle', { email: item.user_email })}</DialogTitle>
          <DialogDescription>
            {item.type_name}
            {item.tier_requested ? ` · ${t('tier', { tier: item.tier_requested })}` : ''}
          </DialogDescription>
        </DialogHeader>
        {item.answers.length > 0 && (
          <section className='grid gap-2'>
            <h3 className='font-medium'>{t('answers')}</h3>
            <Details rows={item.answers.map((a) => [a.key, a.value])} />
          </section>
        )}
        {can('document.view_sensitive') ? (
          <>
            <p className='text-muted-foreground text-xs'>{t('traced')}</p>
            {item.documents.map((d) => (
              <DocumentViewer key={d.id} document={d} />
            ))}
          </>
        ) : (
          <p className='text-muted-foreground'>{t('noDocumentAccess')}</p>
        )}
        {open ? (
          <>
            <div className='grid gap-2'>
              <Label htmlFor='kyc-reason'>{t('reason')}</Label>
              <Textarea
                id='kyc-reason'
                maxLength={255}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                variant='destructive'
                disabled={busy || !reason.trim()}
                onClick={() => decide('rejected')}
              >
                {t('reject')}
              </Button>
              <Button
                variant='outline'
                disabled={busy || !reason.trim()}
                onClick={() => decide('resubmission_required')}
              >
                {t('askAgain')}
              </Button>
              <Button disabled={busy} onClick={() => decide('approved')}>
                {t('approve')}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <p>
            <StatusBadge status={item.current_status} resource='kycsubmission' /> {item.reason}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function KycTable() {
  const t = useTranslations('kyc');
  const [current, setCurrent] = useState<Submission | null>(null);

  const format = useFormatter();
  const columns: Column<Submission>[] = [
    {
      header: t('date'),
      cell: (k) =>
        format.dateTime(new Date(k.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('email'), cell: (k) => k.user_email },
    { header: t('subject'), cell: (k) => k.type_name ?? '—' },
    { header: t('tierHeader'), cell: (k) => k.tier_requested ?? '—' },
    { header: t('documentsHeader'), cell: (k) => k.documents.length },
    {
      header: t('status'),
      cell: (k) => <StatusBadge status={k.current_status} resource='kycsubmission' />
    },
    {
      header: t('actions'),
      cell: (k) => (
        <Button size='sm' variant='outline' onClick={() => setCurrent(k)}>
          {t('review')}
        </Button>
      )
    }
  ];

  return (
    <>
      <ResourceTable
        queryKey={KEY}
        rowKey={(k) => k.id}
        columns={columns}
        filters={[
          {
            name: 'status',
            label: t('status'),
            initial: 'submitted',
            options: useStatusOptions('kycsubmission', STATUSES)
          },
          {
            name: 'subject',
            label: t('subject'),
            options: (['seller', 'courier'] as const).map((value) => ({
              value,
              label: t(`subjects.${value}`)
            }))
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/kyc/', { params: { query } }))
        }
      />
      {current && <ReviewDialog item={current} onClose={() => setCurrent(null)} />}
    </>
  );
}
