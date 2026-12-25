'use client';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { allCategoriesQuery, CATALOG_KEYS, fetchCategories, type Category } from './api';

type S = components['schemas'];

function Categories() {
  const t = useTranslations('categories');
  const locale = useLocale();
  const { data: all = [] } = useQuery(allCategoriesQuery);
  const name = (c: Pick<Category, 'name_fr' | 'name_en'>) =>
    locale === 'en' ? c.name_en : c.name_fr;
  /** `self` cannot be its own parent. */
  const fields = (self?: string): RecordField[] => [
    { name: 'name_fr', label: t('nameFr'), type: 'text' },
    { name: 'name_en', label: t('nameEn'), type: 'text' },
    { name: 'slug', label: t('slug'), type: 'text' },
    {
      name: 'parent',
      label: t('parent'),
      type: 'select',
      optional: true,
      options: all.filter((c) => c.id !== self).map((c) => ({ value: c.id, label: name(c) }))
    },
    { name: 'sort_order', label: t('order'), type: 'integer' },
    { name: 'high_risk', label: t('highRisk'), type: 'switch' },
    { name: 'is_active', label: t('active'), type: 'switch', hint: t('activeHint') }
  ];
  const columns: Column<Category>[] = [
    { header: t('nameFr'), cell: (c) => c.name_fr },
    { header: t('nameEn'), cell: (c) => c.name_en },
    { header: t('parent'), cell: (c) => (c.parent ? name(c.parent) : '—') },
    { header: t('order'), cell: (c) => c.sort_order ?? 0 },
    { header: t('highRisk'), cell: (c) => (c.high_risk ? t('yes') : '—') },
    {
      header: t('status'),
      cell: (c) => <StatusBadge status={c.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (c) => (
        <div className='flex gap-2'>
          <RecordDialog<S['CategoryAdminRequest']>
            label={t('edit')}
            title={t('editTitle', { name: name(c) })}
            fields={fields(c.id)}
            initial={{ ...c }}
            invalidate={[CATALOG_KEYS.categories]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/categories/{id}/', {
                  params: { path: { id: c.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={name(c)}
            invalidate={[CATALOG_KEYS.categories]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/categories/{id}/', {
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
      title={t('categories')}
      action={
        <RecordDialog<S['CategoryAdminRequest']>
          label={t('addCategory')}
          title={t('addCategory')}
          fields={fields()}
          initial={{ sort_order: 0, is_active: true }}
          invalidate={[CATALOG_KEYS.categories]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/categories/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={CATALOG_KEYS.categories}
        rowKey={(c) => c.id}
        columns={columns}
        fetchPage={fetchCategories}
      />
    </Section>
  );
}

function Brands() {
  const t = useTranslations('categories');
  const fields: RecordField[] = [
    { name: 'name', label: t('name'), type: 'text' },
    { name: 'slug', label: t('slug'), type: 'text' },
    { name: 'is_active', label: t('active'), type: 'switch', hint: t('activeHint') }
  ];
  const columns: Column<S['BrandAdmin']>[] = [
    { header: t('name'), cell: (b) => b.name },
    { header: t('slug'), cell: (b) => b.slug },
    {
      header: t('status'),
      cell: (b) => <StatusBadge status={b.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (b) => (
        <div className='flex gap-2'>
          <RecordDialog<S['BrandAdminRequest']>
            label={t('edit')}
            title={t('editTitle', { name: b.name })}
            fields={fields}
            initial={{ ...b }}
            invalidate={[CATALOG_KEYS.brands]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/brands/{id}/', {
                  params: { path: { id: b.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={b.name}
            invalidate={[CATALOG_KEYS.brands]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/brands/{id}/', { params: { path: { id: b.id } } })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <Section
      title={t('brands')}
      action={
        <RecordDialog<S['BrandAdminRequest']>
          label={t('addBrand')}
          title={t('addBrand')}
          fields={fields}
          initial={{ is_active: true }}
          invalidate={[CATALOG_KEYS.brands]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/brands/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={CATALOG_KEYS.brands}
        rowKey={(b) => b.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/brands/', { params: { query: query as never } }))
        }
      />
    </Section>
  );
}

function Units() {
  const t = useTranslations('categories');
  const fields: RecordField[] = [
    { name: 'code', label: t('code'), type: 'text' },
    { name: 'name_fr', label: t('nameFr'), type: 'text' },
    { name: 'name_en', label: t('nameEn'), type: 'text' }
  ];
  const columns: Column<S['Unit']>[] = [
    { header: t('code'), cell: (u) => u.code },
    { header: t('nameFr'), cell: (u) => u.name_fr },
    { header: t('nameEn'), cell: (u) => u.name_en },
    {
      header: t('actions'),
      cell: (u) => (
        <div className='flex gap-2'>
          <RecordDialog<S['UnitRequest']>
            label={t('edit')}
            title={t('editTitle', { name: u.code })}
            fields={fields}
            initial={{ ...u }}
            invalidate={[CATALOG_KEYS.units]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/units/{id}/', {
                  params: { path: { id: u.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={u.name_fr}
            invalidate={[CATALOG_KEYS.units]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/units/{id}/', { params: { path: { id: u.id } } })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <Section
      title={t('units')}
      action={
        <RecordDialog<S['UnitRequest']>
          label={t('addUnit')}
          title={t('addUnit')}
          fields={fields}
          initial={{}}
          invalidate={[CATALOG_KEYS.units]}
          onSave={async (body) => unwrap(await api.POST('/api/v1/admin/units/', { body }))}
        />
      }
    >
      <ResourceTable
        queryKey={CATALOG_KEYS.units}
        rowKey={(u) => u.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/units/', { params: { query: query as never } }))
        }
      />
    </Section>
  );
}

export function CategoriesScreen() {
  return (
    <div className='grid gap-8'>
      <Categories />
      <Brands />
      <Units />
    </div>
  );
}
