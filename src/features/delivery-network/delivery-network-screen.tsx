'use client';
import { useTranslations } from 'next-intl';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { PickupPoints } from './pickup-points';
import {
  fetchPartners,
  fetchZones,
  KEYS,
  toOptions,
  useReferences,
  zoneName,
  type References
} from './references';

type S = components['schemas'];

const PARTNER_TYPES = ['rider_team', 'intercity', 'formal_courier'] as const;
function Rates({ refs }: { refs: References }) {
  const t = useTranslations('network');
  const money = useMoney();
  const fields: RecordField[] = [
    { name: 'partner', label: t('partner'), type: 'select', options: toOptions(refs.partner) },
    { name: 'from_zone', label: t('from'), type: 'select', options: toOptions(refs.zone) },
    { name: 'to_zone', label: t('to'), type: 'select', options: toOptions(refs.zone) },
    { name: 'eta_hours', label: t('eta'), type: 'integer' },
    { name: 'base_fee_xaf', label: t('baseFee'), type: 'integer' },
    { name: 'per_kg_xaf', label: t('perKg'), type: 'integer' },
    { name: 'pickup_pay_xaf', label: t('pickupPay'), type: 'integer' },
    { name: 'intercity_pay_xaf', label: t('intercityPay'), type: 'integer' },
    { name: 'last_mile_pay_xaf', label: t('lastMilePay'), type: 'integer' },
    { name: 'point_fee_xaf', label: t('pointFee'), type: 'integer', optional: true },
    { name: 'is_active', label: t('active'), type: 'switch' }
  ];
  const columns: Column<S['Rate']>[] = [
    { header: t('partner'), cell: (r) => r.partner.name },
    { header: t('from'), cell: (r) => zoneName(r.from_zone) },
    { header: t('to'), cell: (r) => zoneName(r.to_zone) },
    { header: t('baseFee'), cell: (r) => money(r.base_fee_xaf) },
    {
      header: t('couriersPay'),
      cell: (r) =>
        money((r.pickup_pay_xaf ?? 0) + (r.intercity_pay_xaf ?? 0) + (r.last_mile_pay_xaf ?? 0))
    },
    { header: t('eta'), cell: (r) => r.eta_hours },
    {
      header: t('status'),
      cell: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (r) => (
        <div className='flex gap-2'>
          <RecordDialog<S['RateRequest']>
            label={t('edit')}
            title={t('editRate')}
            fields={fields}
            initial={r}
            invalidate={[KEYS.rates]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/shipping-rates/{id}/', {
                  params: { path: { id: r.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={`r{r.partner.name} · r{zoneName(r.from_zone)} → r{zoneName(r.to_zone)}`}
            invalidate={[KEYS.rates]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/shipping-rates/{id}/', {
                  params: { path: { id: r.id } }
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
      title={t('rates')}
      action={
        <RecordDialog<S['RateRequest']>
          label={t('addRate')}
          title={t('addRate')}
          fields={fields}
          initial={{
            per_kg_xaf: 0,
            pickup_pay_xaf: 0,
            intercity_pay_xaf: 0,
            last_mile_pay_xaf: 0,
            is_active: true
          }}
          invalidate={[KEYS.rates]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/shipping-rates/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={KEYS.rates}
        rowKey={(r) => r.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(
            await api.GET('/api/v1/admin/shipping-rates/', { params: { query: query as never } })
          )
        }
      />
    </Section>
  );
}

function Partners() {
  const t = useTranslations('network');
  const fields: RecordField[] = [
    { name: 'name', label: t('name'), type: 'text' },
    {
      name: 'type',
      label: t('type'),
      type: 'select',
      options: PARTNER_TYPES.map((value) => ({ value, label: t(`types.${value}`) }))
    },
    { name: 'liability_cap_xaf', label: t('liability'), type: 'integer', optional: true },
    { name: 'active', label: t('active'), type: 'switch' }
  ];
  const columns: Column<S['Partner']>[] = [
    { header: t('name'), cell: (p) => p.name },
    { header: t('type'), cell: (p) => t(`types.${p.type}`) },
    { header: t('status'), cell: (p) => <StatusBadge status={p.active ? 'active' : 'inactive'} /> },
    {
      header: t('actions'),
      cell: (p) => (
        <div className='flex gap-2'>
          <RecordDialog<S['PatchedPartnerRequest']>
            label={t('edit')}
            title={t('editPartner')}
            fields={fields}
            initial={p}
            invalidate={[KEYS.partners]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/partners/{id}/', {
                  params: { path: { id: p.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={p.name}
            invalidate={[KEYS.partners]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/partners/{id}/', { params: { path: { id: p.id } } })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <Section
      title={t('partners')}
      action={
        <RecordDialog<S['PartnerRequest']>
          label={t('addPartner')}
          title={t('addPartner')}
          fields={fields}
          initial={{ active: true }}
          invalidate={[KEYS.partners]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/partners/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={KEYS.partners}
        rowKey={(p) => p.id}
        columns={columns}
        fetchPage={fetchPartners}
      />
    </Section>
  );
}

function Zones({ refs }: { refs: References }) {
  const t = useTranslations('network');
  const fields: RecordField[] = [
    { name: 'city', label: t('city'), type: 'select', options: toOptions(refs.city) },
    { name: 'name', label: t('name'), type: 'text' },
    { name: 'is_default', label: t('defaultZone'), type: 'switch' }
  ];
  const columns: Column<S['ZoneAdmin']>[] = [
    { header: t('city'), cell: (z) => z.city.name },
    { header: t('name'), cell: (z) => z.name },
    { header: t('defaultZone'), cell: (z) => (z.is_default ? t('yes') : '—') },
    {
      header: t('actions'),
      cell: (z) => (
        <div className='flex gap-2'>
          <RecordDialog<S['ZoneAdminRequest']>
            label={t('edit')}
            title={t('editZone')}
            fields={fields}
            initial={z}
            invalidate={[KEYS.zones]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/zones/{id}/', {
                  params: { path: { id: z.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={zoneName(z)}
            invalidate={[KEYS.zones]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/zones/{id}/', { params: { path: { id: z.id } } })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <Section
      title={t('zones')}
      action={
        <RecordDialog<S['ZoneAdminRequest']>
          label={t('addZone')}
          title={t('addZone')}
          fields={fields}
          initial={{}}
          invalidate={[KEYS.zones]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/zones/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={KEYS.zones}
        rowKey={(z) => z.id}
        columns={columns}
        fetchPage={fetchZones}
      />
    </Section>
  );
}

/** Reasons a courier can pick when a delivery fails. */
function FailureReasons() {
  const t = useTranslations('network');
  const fields: RecordField[] = [
    { name: 'label_fr', label: t('labelFr'), type: 'text' },
    { name: 'label_en', label: t('labelEn'), type: 'text', optional: true },
    { name: 'code', label: t('code'), type: 'text', hint: t('codeHint') },
    { name: 'sort_order', label: t('order'), type: 'integer' },
    { name: 'client_fault', label: t('clientFault'), type: 'switch' },
    { name: 'is_active', label: t('active'), type: 'switch' }
  ];
  const columns: Column<S['FailureReasonAdmin']>[] = [
    { header: t('labelFr'), cell: (r) => r.label_fr },
    { header: t('labelEn'), cell: (r) => r.label_en || '—' },
    { header: t('clientFault'), cell: (r) => (r.client_fault ? t('yes') : '—') },
    {
      header: t('status'),
      cell: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (r) => (
        <div className='flex gap-2'>
          <RecordDialog<S['FailureReasonAdminRequest']>
            label={t('edit')}
            title={t('editReason')}
            fields={fields}
            initial={r}
            invalidate={[KEYS.reasons]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/failure-reasons/{id}/', {
                  params: { path: { id: r.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={r.label_fr}
            invalidate={[KEYS.reasons]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/failure-reasons/{id}/', {
                  params: { path: { id: r.id } }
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
      title={t('reasons')}
      action={
        <RecordDialog<S['FailureReasonAdminRequest']>
          label={t('addReason')}
          title={t('addReason')}
          fields={fields}
          initial={{ sort_order: 0, is_active: true }}
          invalidate={[KEYS.reasons]}
          onSave={async (body) =>
            unwrap(await api.POST('/api/v1/admin/failure-reasons/', { body }))
          }
        />
      }
    >
      <ResourceTable
        queryKey={KEYS.reasons}
        rowKey={(r) => r.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(
            await api.GET('/api/v1/admin/failure-reasons/', { params: { query: query as never } })
          )
        }
      />
    </Section>
  );
}

export function DeliveryNetworkScreen() {
  const refs = useReferences();
  return (
    <div className='grid gap-8'>
      <Rates refs={refs} />
      <Partners />
      <PickupPoints refs={refs} />
      <Zones refs={refs} />
      <FailureReasons />
    </div>
  );
}
