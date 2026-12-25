'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Details } from '@/components/data/details';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useMoney } from '@/hooks/use-money';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { allCategoriesQuery, CATALOG_KEYS } from './api';

type Product = components['schemas']['Product'];

const STATUSES = ['active', 'draft', 'sold_out', 'hidden_by_plan', 'suspended'];

function ModerationAction({ product, onDone }: { product: Product; onDone?: () => void }) {
  const t = useTranslations('products');
  const suspend = product.current_status !== 'suspended';
  return (
    <ActionDialog
      label={suspend ? t('suspend') : t('restore')}
      title={suspend ? t('suspend') : t('restore')}
      description={`${product.title}. ${suspend ? t('suspendHelp') : t('restoreHelp')}`}
      destructive={suspend}
      withReason
      invalidate={[CATALOG_KEYS.products]}
      onConfirm={async (reason) => {
        unwrap(
          await api.POST('/api/v1/admin/products/{id}/moderation/', {
            params: { path: { id: product.id } },
            body: { suspend, reason }
          })
        );
        onDone?.();
      }}
    />
  );
}

function ProductDialog({
  product,
  category,
  onClose
}: {
  product: Product;
  category?: string;
  onClose: () => void;
}) {
  const t = useTranslations('products');
  const money = useMoney();
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{product.title}</DialogTitle>
        </DialogHeader>
        {product.photos.length > 0 && (
          <div className='flex gap-2 overflow-x-auto'>
            {product.photos.map((url, index) => (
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
        <Details
          rows={[
            [t('status'), <StatusBadge key='s' status={product.current_status} />],
            [t('shop'), product.shop_name],
            [t('category'), category ?? '—'],
            [
              t('condition'),
              product.condition && t.has(`conditions.${product.condition}`)
                ? t(`conditions.${product.condition}`)
                : (product.condition ?? '—')
            ],
            [t('price'), money(product.price_xaf)],
            [t('stock'), product.stock_quantity ?? 0],
            [t('imei'), product.imei || '—'],
            [
              t('text'),
              <span key='d' className='whitespace-pre-wrap'>
                {product.description || '—'}
              </span>
            ]
          ]}
        />
        {product.variants.length > 0 && (
          <ul className='divide-y rounded-md border'>
            {product.variants.map((v) => (
              <li key={v.id} className='flex justify-between gap-4 p-3'>
                <span>{v.name}</span>
                <span className='shrink-0'>
                  {money(v.price_xaf)} · {t('inStock', { count: v.stock_quantity ?? 0 })}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className='flex justify-end'>
          <ModerationAction product={product} onDone={onClose} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ProductsTable() {
  const t = useTranslations('products');
  const locale = useLocale();
  const format = useFormatter();
  const money = useMoney();
  const [current, setCurrent] = useState<Product | null>(null);
  const categories = useQuery(allCategoriesQuery);
  const names = new Map(
    categories.data?.map((c) => [c.id, locale === 'en' ? c.name_en : c.name_fr])
  );
  const columns: Column<Product>[] = [
    { header: t('name'), cell: (p) => p.title },
    { header: t('shop'), cell: (p) => p.shop_name },
    {
      header: t('category'),
      cell: (p) => (locale === 'en' ? p.category.name_en : p.category.name_fr)
    },
    { header: t('price'), cell: (p) => money(p.price_xaf) },
    { header: t('stock'), cell: (p) => p.stock_quantity ?? 0 },
    {
      header: t('created'),
      cell: (p) => format.dateTime(new Date(p.created_at), { dateStyle: 'short' })
    },
    {
      header: t('status'),
      cell: (p) => <StatusBadge status={p.current_status} resource='product' />
    },
    {
      header: t('actions'),
      cell: (p) => (
        <div className='flex gap-2'>
          <Button size='sm' variant='outline' onClick={() => setCurrent(p)}>
            {t('open')}
          </Button>
          <ModerationAction product={p} />
        </div>
      )
    }
  ];
  return (
    <>
      <ResourceTable
        queryKey={CATALOG_KEYS.products}
        rowKey={(p) => p.id}
        columns={columns}
        searchLabel={t('search')}
        filters={[
          {
            name: 'status',
            label: t('status'),
            options: useStatusOptions('product', STATUSES)
          },
          {
            name: 'category',
            label: t('category'),
            options: [...names].map(([value, label]) => ({ value, label }))
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/products/', { params: { query } }))
        }
      />
      {current && (
        <ProductDialog
          product={current}
          category={locale === 'en' ? current.category.name_en : current.category.name_fr}
          onClose={() => setCurrent(null)}
        />
      )}
    </>
  );
}
