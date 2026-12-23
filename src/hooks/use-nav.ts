'use client';

import { useQuery } from '@tanstack/react-query';
import { staffMeQuery } from '@/features/auth/api';
import type { NavItem, NavGroup } from '@/types';

function filterItems(items: NavItem[], allowed: Set<string> | null): NavItem[] {
  return items
    .filter((item) => {
      const code = item.access?.permission;
      // While permissions load (or on error) only items without a requirement show.
      return !code || (allowed?.has(code) ?? false);
    })
    .map((item) => (item.items ? { ...item, items: filterItems(item.items, allowed) } : item));
}

/** Menu items hidden unless the staff role holds `access.permission` (Django stays the real guard). */
function useAllowed() {
  const { data } = useQuery(staffMeQuery);
  return data ? new Set(data.permissions) : null;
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
