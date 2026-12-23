'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Details } from '@/components/data/details';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useCan } from '@/hooks/use-can';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap, type ListQuery } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Inspection = components['schemas']['InspectionAdmin'];

const KEY = ['admin', 'inspections'] as const;
const INVALIDATE = [KEY, ['admin', 'dashboard']] as const;

/** Active couriers do the inspections. The API lists them to staff who manage couriers. */
function useInspectors() {
  const can = useCan();
  return useQuery({
    queryKey: ['admin', 'couriers', 'active'],
    enabled: can('courier.manage'),
    queryFn: async () => {
      const query: ListQuery = { page: 1, page_size: 100, status: 'active' };
      return unwrap(await api.GET('/api/v1/admin/couriers/', { params: { query } })).results;
    }
  }).data;
}

function ScheduleButton({ inspection }: { inspection: Inspection }) {
  const t = useTranslations('inspections');
  const inspectors = useInspectors();
  const [inspector, setInspector] = useState('');
  if (!inspectors) return null;
  return (
    <ActionDialog
      label={t('schedule')}
      title={`${t('schedule')} · ${inspection.title}`}
      description={t('scheduleHelp')}
      ready={Boolean(inspector)}
      invalidate={INVALIDATE}
      onOpen={() => setInspector('')}
      onConfirm={async () =>
        unwrap(
          await api.POST('/api/v1/admin/inspections/{id}/schedule/', {
            params: { path: { id: inspection.id } },
            body: { inspector }
          })
        )
      }
    >
      <div className='grid gap-2'>
        <Label htmlFor='inspector'>{t('inspector')}</Label>
        <NativeSelect
          id='inspector'
          value={inspector}
          onChange={(e) => setInspector(e.target.value)}
        >
          <NativeSelectOption value=''>—</NativeSelectOption>
          {inspectors.map((c) => (
            <NativeSelectOption key={c.user} value={c.user}>
              {c.email}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </ActionDialog>
  );
}

function CancelButton({ inspection }: { inspection: Inspection }) {
  const t = useTranslations('inspections');
  const money = useMoney();
  return (
    <ActionDialog
      label={t('cancel')}
      title={`${t('cancel')} · ${inspection.title}`}
      description={t('cancelHelp', { amount: money(inspection.fee_xaf) })}
      destructive
      withReason
      invalidate={INVALIDATE}
      onConfirm={async (reason) =>
        unwrap(
          await api.POST('/api/v1/admin/inspections/{id}/cancel/', {
            params: { path: { id: inspection.id } },
            body: { reason }
          })
        )
      }
    />
  );
}

function InspectionButton({ inspection }: { inspection: Inspection }) {
  const t = useTranslations('inspections');
  const money = useMoney();
  const format = useFormatter();
  const inspectors = useInspectors();
  const [open, setOpen] = useState(false);
  const inspector = inspectors?.find((c) => c.user === inspection.inspector)?.email;
  const verdict = inspection.conforms ? t('conforms') : t('notConforms');
  return (
    <>
      <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
        {t('open')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>{inspection.title}</DialogTitle>
          </DialogHeader>
          <Details
            rows={[
              [t('status'), <StatusBadge key='s' status={inspection.current_status} />],
              [t('shop'), inspection.shop],
              [t('fee'), money(inspection.fee_xaf)],
              [t('inspectorPay'), money(inspection.inspector_pay_xaf)],
              [t('inspector'), inspector ?? (inspection.inspector ? t('assigned') : '—')],
              [t('questions'), inspection.questions || '—'],
              [t('verdict'), typeof inspection.conforms === 'boolean' ? verdict : '—'],
              [
                t('report'),
                <p key='r' className='whitespace-pre-wrap'>
                  {inspection.report || '—'}
                </p>
              ],
              [
                t('doneAt'),
                inspection.done_at
                  ? format.dateTime(new Date(inspection.done_at), {
                      dateStyle: 'short',
                      timeStyle: 'short'
                    })
                  : '—'
              ]
            ]}
          />
          {inspection.photos.length > 0 && (
            <div className='flex gap-2 overflow-x-auto'>
              {inspection.photos.map((url, index) => (
                // Cloudinary already serves resized photos.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={url}
                  src={url}
                  alt={t('photo', { number: index + 1 })}
                  className='h-40 rounded-md border object-contain'
                />
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function InspectionsTable() {
  const t = useTranslations('inspections');
  const ts = useTranslations('status');
  const money = useMoney();
  const format = useFormatter();
  const columns: Column<Inspection>[] = [
    {
      header: t('date'),
      cell: (i) => format.dateTime(new Date(i.created_at), { dateStyle: 'short' })
    },
    { header: t('product'), cell: (i) => i.title },
    { header: t('shop'), cell: (i) => i.shop },
    { header: t('fee'), cell: (i) => money(i.fee_xaf) },
    { header: t('status'), cell: (i) => <StatusBadge status={i.current_status} /> },
    {
      header: t('actions'),
      cell: (i) => (
        <div className='flex flex-wrap gap-2'>
          <InspectionButton inspection={i} />
          {i.current_status === 'paid' && <ScheduleButton inspection={i} />}
          {['paid', 'scheduled'].includes(i.current_status ?? '') && (
            <CancelButton inspection={i} />
          )}
        </div>
      )
    }
  ];
  return (
    <ResourceTable
      queryKey={KEY}
      rowKey={(i) => i.id}
      columns={columns}
      filters={[
        {
          name: 'status',
          label: t('status'),
          options: ['paid', 'scheduled', 'done', 'cancelled'].map((value) => ({
            value,
            label: ts(value)
          }))
        }
      ]}
      fetchPage={async (query) =>
        unwrap(await api.GET('/api/v1/admin/inspections/', { params: { query } }))
      }
    />
  );
}
