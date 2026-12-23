'use client';
import { useTranslations } from 'next-intl';
import { useStaffAction } from '@/components/data/action-dialog';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { Switch } from '@/components/ui/switch';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { PickupPoints } from './pickup-points';
import {
  fetchCities,
  fetchPartners,
  fetchZones,
  KEYS,
  toOptions,
  useReferences,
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
    { header: t('partner'), cell: (r) => refs.partner.get(r.partner) ?? '…' },
    { header: t('from'), cell: (r) => refs.zone.get(r.from_zone) ?? '…' },
    { header: t('to'), cell: (r) => refs.zone.get(r.to_zone) ?? '…' },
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
    { header: t('city'), cell: (z) => refs.city.get(z.city) ?? '…' },
    { header: t('name'), cell: (z) => z.name },
    { header: t('defaultZone'), cell: (z) => (z.is_default ? t('yes') : '—') },
    {
      header: t('actions'),
      cell: (z) => (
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

function Cities() {
  const t = useTranslations('network');
  const { run, busy } = useStaffAction([KEYS.cities]);
  const columns: Column<S['CityAdmin']>[] = [
    { header: t('city'), cell: (c) => c.name },
    {
      header: t('open'),
      cell: (c) => (
        <Switch
          aria-label={t('openCity', { city: c.name })}
          checked={c.launch_enabled ?? false}
          disabled={busy}
          onCheckedChange={(launch_enabled) =>
            run(async () =>
              unwrap(
                await api.PATCH('/api/v1/admin/cities/{id}/', {
                  params: { path: { id: c.id } },
                  body: { launch_enabled }
                })
              )
            )
          }
        />
      )
    }
  ];
  return (
    <Section title={t('cities')}>
      <ResourceTable
        queryKey={KEYS.cities}
        rowKey={(c) => c.id}
        columns={columns}
        fetchPage={fetchCities}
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
      <Cities />
    </div>
  );
}
