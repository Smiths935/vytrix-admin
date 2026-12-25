'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useStaffAction } from '@/components/data/action-dialog';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { Switch } from '@/components/ui/switch';
import { fetchCities, KEYS as NETWORK } from '@/features/delivery-network/references';
import { api } from '@/lib/api/client';
import { fetchAll, unwrap, type ListQuery } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type S = components['schemas'];

const KEYS = {
  countries: ['admin', 'countries'],
  regions: ['admin', 'regions'],
  cities: NETWORK.cities
} as const;

const fetchCountries = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/countries/', { params: { query: query as never } }));
const fetchRegions = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/regions/', { params: { query: query as never } }));

function Countries() {
  const t = useTranslations('geography');
  const fields: RecordField[] = [
    { name: 'name', label: t('name'), type: 'text' },
    { name: 'iso_code', label: t('iso'), type: 'text', maxLength: 2, hint: t('isoHint') },
    { name: 'phone_code', label: t('phoneCode'), type: 'text', hint: t('phoneHint') },
    { name: 'currency', label: t('currency'), type: 'text', maxLength: 3, hint: t('currencyHint') },
    { name: 'is_active', label: t('active'), type: 'switch' }
  ];
  const columns: Column<S['CountryAdmin']>[] = [
    { header: t('name'), cell: (c) => c.name },
    { header: t('iso'), cell: (c) => c.iso_code },
    { header: t('phoneCode'), cell: (c) => c.phone_code },
    { header: t('currency'), cell: (c) => c.currency },
    {
      header: t('status'),
      cell: (c) => <StatusBadge status={c.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (c) => (
        <div className='flex gap-2'>
          <RecordDialog<S['CountryAdminRequest']>
            label={t('edit')}
            title={t('editTitle', { name: c.name })}
            fields={fields}
            initial={c}
            invalidate={[KEYS.countries, KEYS.regions, KEYS.cities]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/countries/{id}/', {
                  params: { path: { id: c.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={c.name}
            invalidate={[KEYS.countries]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/countries/{id}/', {
                  params: { path: { id: c.id } }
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
      title={t('countries')}
      action={
        <RecordDialog<S['CountryAdminRequest']>
          label={t('addCountry')}
          title={t('addCountry')}
          fields={fields}
          initial={{ currency: 'XAF', is_active: true }}
          invalidate={[KEYS.countries]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/countries/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={KEYS.countries}
        rowKey={(c) => c.id}
        columns={columns}
        searchLabel={t('searchName')}
        fetchPage={fetchCountries}
      />
    </Section>
  );
}

function Regions({ countries }: { countries: S['CountryAdmin'][] }) {
  const t = useTranslations('geography');
  const fields: RecordField[] = [
    {
      name: 'country',
      label: t('country'),
      type: 'select',
      options: countries.map((c) => ({ value: c.id, label: c.name }))
    },
    { name: 'name', label: t('name'), type: 'text' }
  ];
  const columns: Column<S['Region']>[] = [
    { header: t('name'), cell: (r) => r.name },
    { header: t('country'), cell: (r) => r.country.name },
    {
      header: t('actions'),
      cell: (r) => (
        <div className='flex gap-2'>
          <RecordDialog<S['RegionRequest']>
            label={t('edit')}
            title={t('editTitle', { name: r.name })}
            fields={fields}
            initial={r}
            invalidate={[KEYS.regions, KEYS.cities]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/regions/{id}/', {
                  params: { path: { id: r.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={r.name}
            invalidate={[KEYS.regions]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/regions/{id}/', { params: { path: { id: r.id } } })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <Section
      title={t('regions')}
      action={
        <RecordDialog<S['RegionRequest']>
          label={t('addRegion')}
          title={t('addRegion')}
          fields={fields}
          initial={{ country: countries.length === 1 ? countries[0].id : undefined }}
          invalidate={[KEYS.regions]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/regions/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={KEYS.regions}
        rowKey={(r) => r.id}
        columns={columns}
        searchLabel={t('searchName')}
        filters={[
          {
            name: 'country',
            label: t('country'),
            options: countries.map((c) => ({ value: c.iso_code, label: c.name }))
          }
        ]}
        fetchPage={fetchRegions}
      />
    </Section>
  );
}

function Cities({ regions }: { regions: S['Region'][] }) {
  const t = useTranslations('geography');
  const { run, busy } = useStaffAction([KEYS.cities]);
  const options = regions.map((r) => ({ value: r.id, label: `${r.country.iso_code} · ${r.name}` }));
  const fields: RecordField[] = [
    { name: 'region', label: t('region'), type: 'select', options },
    { name: 'name', label: t('name'), type: 'text' },
    { name: 'launch_enabled', label: t('open'), type: 'switch' }
  ];
  const patch = async (id: string, body: S['PatchedCityRequest']) =>
    unwrap(await api.PATCH('/api/v1/admin/cities/{id}/', { params: { path: { id } }, body }));
  const columns: Column<S['City']>[] = [
    { header: t('name'), cell: (c) => c.name },
    { header: t('region'), cell: (c) => c.region.name },
    { header: t('country'), cell: (c) => c.region.country.name },
    {
      header: t('open'),
      cell: (c) => (
        <Switch
          aria-label={t('openCity', { city: c.name })}
          checked={c.launch_enabled ?? false}
          disabled={busy}
          onCheckedChange={(launch_enabled) => run(() => patch(c.id, { launch_enabled }))}
        />
      )
    },
    {
      header: t('actions'),
      cell: (c) => (
        <div className='flex gap-2'>
          <RecordDialog<S['CityRequest']>
            label={t('edit')}
            title={t('editTitle', { name: c.name })}
            fields={fields}
            initial={c}
            invalidate={[KEYS.cities]}
            onSave={(body) => patch(c.id, body)}
          />
          <DeleteButton
            name={c.name}
            invalidate={[KEYS.cities]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/cities/{id}/', { params: { path: { id: c.id } } })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <Section
      title={t('cities')}
      action={
        <RecordDialog<S['CityRequest']>
          label={t('addCity')}
          title={t('addCity')}
          fields={fields}
          initial={{}}
          invalidate={[KEYS.cities]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/cities/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={KEYS.cities}
        rowKey={(c) => c.id}
        columns={columns}
        searchLabel={t('searchName')}
        filters={[
          { name: 'region', label: t('region'), options },
          {
            name: 'launch_enabled',
            label: t('open'),
            options: [
              { value: 'true', label: t('yes') },
              { value: 'false', label: t('no') }
            ]
          }
        ]}
        fetchPage={fetchCities}
      />
    </Section>
  );
}

export function GeographyScreen() {
  const { data: countries = [] } = useQuery({
    queryKey: [...KEYS.countries, 'all'],
    queryFn: () => fetchAll(fetchCountries)
  });
  const { data: regions = [] } = useQuery({
    queryKey: [...KEYS.regions, 'all'],
    queryFn: () => fetchAll(fetchRegions)
  });
  return (
    <div className='grid gap-8'>
      <Cities regions={regions} />
      <Regions countries={countries} />
      <Countries />
    </div>
  );
}
