'use client';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { allCategoriesQuery, CATALOG_KEYS, fetchCategories, type Category } from './api';

type S = components['schemas'];

function Section({
  title,
  action,
  children
}: {
  title: string;
  action: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className='grid gap-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-lg font-semibold'>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Categories() {
  const t = useTranslations('categories');
  const locale = useLocale();
  const { data: all = [] } = useQuery(allCategoriesQuery);
  const name = (c: Category) => (locale === 'en' ? c.name_en : c.name_fr);
  const names = new Map(all.map((c) => [c.id, name(c)]));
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
    { name: 'high_risk', label: t('highRisk'), type: 'switch' }
  ];
  const columns: Column<Category>[] = [
    { header: t('nameFr'), cell: (c) => c.name_fr },
    { header: t('nameEn'), cell: (c) => c.name_en },
    { header: t('parent'), cell: (c) => (c.parent ? (names.get(c.parent) ?? '…') : '—') },
    { header: t('order'), cell: (c) => c.sort_order ?? 0 },
    { header: t('highRisk'), cell: (c) => (c.high_risk ? t('yes') : '—') },
    {
      header: t('actions'),
      cell: (c) => (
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
          initial={{ sort_order: 0 }}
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
    { name: 'slug', label: t('slug'), type: 'text' }
  ];
  const columns: Column<S['BrandAdmin']>[] = [
    { header: t('name'), cell: (b) => b.name },
    { header: t('slug'), cell: (b) => b.slug },
    {
      header: t('actions'),
      cell: (b) => (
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
          initial={{}}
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
