'use client';

import { usePathname } from 'next/navigation';
import { navGroups } from '@/config/nav-config';
import { useNavTitle } from './use-nav-title';

const TITLES = new Map(
  navGroups
    .flatMap((group) => group.items)
    .flatMap((item) => [item, ...(item.items ?? [])])
    .map((item) => [item.url, item.title])
);

/** Breadcrumbs from the path, named like the matching menu entry when there is one. */
export function useBreadcrumbs() {
  const pathname = usePathname();
  const tn = useNavTitle();
  const segments = pathname.split('/').filter(Boolean);
  return segments.map((segment, index) => {
    const link = `/${segments.slice(0, index + 1).join('/')}`;
    const fallback = segment.charAt(0).toUpperCase() + segment.slice(1);
    return { title: tn(TITLES.get(link) ?? fallback), link };
  });
}
