'use client';
import { useTranslations } from 'next-intl';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { useCan } from '@/hooks/use-can';
import { api } from '@/lib/api/client';
import { ApiError, unwrap, type ListQuery } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { toOptions, type References } from './references';

type PickupPoint = components['schemas']['PickupPointAdmin'];
type PickupPointInput = components['schemas']['PickupPointAdminRequest'];
/** What the form edits: the manager by e-mail, the opening hours as one line per period. */
type Form = Omit<PickupPointInput, 'manager' | 'opening_hours'> & {
  manager_email: string;
  hours: string;
};

const KEY = ['admin', 'pickup-points'] as const;

/** `{"lun-sam": "8h-18h"}` to "lun-sam: 8h-18h", and back. */
function hoursToText(hours: unknown) {
  return Object.entries((hours ?? {}) as Record<string, string>)
    .map(([days, time]) => `${days}: ${time}`)
    .join('\n');
}

function textToHours(text: string) {
  const lines = text.split('\n').filter((line) => line.trim());
  return Object.fromEntries(
    lines.map((line) => {
      const [days, ...time] = line.split(':');
      return [days.trim(), time.join(':').trim()];
    })
  );
}

export function PickupPoints({ refs }: { refs: References }) {
  const t = useTranslations('network');
  const can = useCan();
  // The manager is found by e-mail in the list of accounts.
  const canFindManager = can('user.view');

  async function toInput({ manager_email, hours, ...rest }: Form, current?: PickupPoint) {
    const email = manager_email?.trim().toLowerCase();
    let manager = current?.manager.id;
    if (email) {
      const query: ListQuery = { page: 1, page_size: 100, q: email };
      const { results } = unwrap(await api.GET('/api/v1/admin/users/', { params: { query } }));
      manager = results.find((u) => u.email.toLowerCase() === email)?.id;
    }
    if (!manager) throw new ApiError(400, t('unknownManager'));
    return { ...rest, manager, opening_hours: textToHours(hours) };
  }

  const fields = (editing: boolean): RecordField[] => [
    { name: 'name', label: t('name'), type: 'text', maxLength: 120 },
    { name: 'city', label: t('city'), type: 'select', options: toOptions(refs.city) },
    { name: 'partner', label: t('partner'), type: 'select', options: toOptions(refs.partner) },
    ...(canFindManager
      ? [
          {
            name: 'manager_email',
            label: t('managerEmail'),
            type: 'text' as const,
            optional: editing,
            hint: editing ? t('managerKeepHint') : t('managerHint')
          }
        ]
      : []),
    { name: 'address_text', label: t('address'), type: 'text', maxLength: 255 },
    { name: 'hours', label: t('hours'), type: 'textarea', optional: true, hint: t('hoursHint') },
    { name: 'lat', label: t('lat'), type: 'decimal', optional: true },
    { name: 'lng', label: t('lng'), type: 'decimal', optional: true },
    { name: 'is_active', label: t('active'), type: 'switch' }
  ];

  const columns: Column<PickupPoint>[] = [
    { header: t('name'), cell: (p) => p.name },
    { header: t('city'), cell: (p) => p.city.name },
    { header: t('partner'), cell: (p) => p.partner.name },
    { header: t('address'), cell: (p) => p.address_text },
    {
      header: t('hours'),
      cell: (p) => (
        <span className='whitespace-pre-line'>{hoursToText(p.opening_hours) || '—'}</span>
      )
    },
    {
      header: t('status'),
      cell: (p) => <StatusBadge status={p.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (p) => (
        <div className='flex gap-2'>
          <RecordDialog<Form>
            label={t('edit')}
            title={t('editPoint')}
            fields={fields(true)}
            initial={{ ...p, hours: hoursToText(p.opening_hours) }}
            invalidate={[KEY]}
            onSave={async (form) =>
              unwrap(
                await api.PATCH('/api/v1/admin/pickup-points/{id}/', {
                  params: { path: { id: p.id } },
                  body: await toInput(form, p)
                })
              )
            }
          />
          <DeleteButton
            name={p.name}
            invalidate={[KEY]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/pickup-points/{id}/', {
                  params: { path: { id: p.id } }
                })
              )
            }
          />
        </div>
      )
    }
  ];

  return (
    <Section
      title={t('points')}
      action={
        canFindManager && (
          <RecordDialog<Form>
            label={t('addPoint')}
            title={t('addPoint')}
            fields={fields(false)}
            initial={{ is_active: true }}
            invalidate={[KEY]}
            onSave={async (form) =>
              unwrap(await api.POST('/api/v1/admin/pickup-points/', { body: await toInput(form) }))
            }
          />
        )
      }
    >
      <ResourceTable
        queryKey={KEY}
        rowKey={(p) => p.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/pickup-points/', { params: { query } }))
        }
      />
    </Section>
  );
}
