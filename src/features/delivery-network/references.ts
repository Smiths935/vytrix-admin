'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { fetchAll, unwrap, type ListQuery } from '@/lib/api/page';

export const KEYS = {
  cities: ['admin', 'cities'],
  partners: ['admin', 'partners'],
  zones: ['admin', 'zones'],
  rates: ['admin', 'shipping-rates'],
  reasons: ['admin', 'failure-reasons']
} as const;

export const fetchCities = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/cities/', { params: { query: query as never } }));
export const fetchPartners = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/partners/', { params: { query: query as never } }));
export const fetchZones = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/zones/', { params: { query: query as never } }));

export const zoneName = ({ name, city }: { name: string; city: { name: string } }) =>
  name === city.name ? name : `${city.name} · ${name}`;

export function useReferences() {
  const cities = useQuery({
    queryKey: [...KEYS.cities, 'all'],
    queryFn: () => fetchAll(fetchCities)
  });
  const partners = useQuery({
    queryKey: [...KEYS.partners, 'all'],
    queryFn: () => fetchAll(fetchPartners)
  });
  const zones = useQuery({ queryKey: [...KEYS.zones, 'all'], queryFn: () => fetchAll(fetchZones) });
  const city = new Map(cities.data?.map((c) => [c.id, c.name]));
  const partner = new Map(partners.data?.map((p) => [p.id, p.name]));
  const zone = new Map(zones.data?.map((z) => [z.id, zoneName(z)]));
  return { city, partner, zone };
}

export const toOptions = (names: Map<string, string>) =>
  [...names].map(([value, label]) => ({ value, label }));

export type References = ReturnType<typeof useReferences>;
