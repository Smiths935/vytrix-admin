import { api } from '@/lib/api/client';
import { unwrap, type ListQuery } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

export type Category = components['schemas']['CategoryAdmin'];

export const CATALOG_KEYS = {
  products: ['admin', 'products'],
  categories: ['admin', 'categories'],
  brands: ['admin', 'brands'],
  units: ['admin', 'units']
} as const;

export const fetchCategories = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/categories/', { params: { query: query as never } }));

/** Every category, page after page: needed to name parents and fill the selects. */
export const allCategoriesQuery = {
  queryKey: [...CATALOG_KEYS.categories, 'all'],
  queryFn: async () => {
    const all: Category[] = [];
    for (let page = 1; ; page++) {
      const { results, count } = await fetchCategories({ page, page_size: 100 });
      all.push(...results);
      if (results.length === 0 || all.length >= count) return all;
    }
  }
};
