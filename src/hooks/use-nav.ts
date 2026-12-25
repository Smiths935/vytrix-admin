'use client';

import { useCan } from '@/hooks/use-can';
import { useFeatures } from '@/hooks/use-features';
import type { NavItem, NavGroup } from '@/types';

type Allowed = (access: NavItem['access']) => boolean;

function filterItems(items: NavItem[], allowed: Allowed): NavItem[] {
  return items
    .filter((item) => allowed(item.access))
    .map((item) => (item.items ? { ...item, items: filterItems(item.items, allowed) } : item));
}

/**
 * Menu items hidden unless the staff role holds `access.permission` and `access.feature` is on
 * (Django stays the real guard). While both load, only items without a requirement show.
 */
function useAllowed(): Allowed {
  const can = useCan();
  const on = useFeatures();
  return (access) =>
    (!access?.permission || can(access.permission)) && (!access?.feature || on(access.feature));
}

export function useFilteredNavItems(items: NavItem[]) {
  return filterItems(items, useAllowed());
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const allowed = useAllowed();
  return groups
    .map((g) => ({ ...g, items: filterItems(g.items, allowed) }))
    .filter((g) => g.items.length > 0);
}
