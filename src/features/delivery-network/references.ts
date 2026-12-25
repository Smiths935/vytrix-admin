'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { unwrap, type ListQuery } from '@/lib/api/page';

export const KEYS = {
  cities: ['admin', 'cities'],
  partners: ['admin', 'partners'],
  zones: ['admin', 'zones'],
  rates: ['admin', 'shipping-rates']
} as const;
/** Reference lists are short; one page is enough to fill the selects. */
const ALL: ListQuery = { page: 1, page_size: 100 };

export const fetchCities = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/cities/', { params: { query: query as never } }));
export const fetchPartners = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/partners/', { params: { query: query as never } }));
export const fetchZones = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/zones/', { params: { query: query as never } }));

export const zoneName = ({ name, city }: { name: string; city: { name: string } }) =>
  name === city.name ? name : `${city.name} · ${name}`;

export function useReferences() {
  const cities = useQuery({ queryKey: [...KEYS.cities, 'all'], queryFn: () => fetchCities(ALL) });
  const partners = useQuery({
    queryKey: [...KEYS.partners, 'all'],
    queryFn: () => fetchPartners(ALL)
  });
  const zones = useQuery({ queryKey: [...KEYS.zones, 'all'], queryFn: () => fetchZones(ALL) });
  const city = new Map(cities.data?.results.map((c) => [c.id, c.name]));
  const partner = new Map(partners.data?.results.map((p) => [p.id, p.name]));
  const zone = new Map(zones.data?.results.map((z) => [z.id, zoneName(z)]));
  return { city, partner, zone };
}

export const toOptions = (names: Map<string, string>) =>
  [...names].map(([value, label]) => ({ value, label }));

export type References = ReturnType<typeof useReferences>;
