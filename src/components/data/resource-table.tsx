'use client';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { ApiError, type ListQuery } from '@/lib/api/page';

export const PAGE_SIZE = 20;

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
}

export interface Filter {
  /** URL parameter accepted by the endpoint. */
  name: string;
  label: string;
  options: { value: string; label: string }[];
  initial?: string;
}

interface Page<T> {
  count: number;
  results: T[];
}

/** Paginated table fed by a vytrix-api list endpoint, with its filters and `q` search. */
export function ResourceTable<T>({
  queryKey,
  fetchPage,
  columns,
  rowKey,
  filters = [],
  searchLabel
}: {
  queryKey: readonly unknown[];
  fetchPage: (query: ListQuery) => Promise<Page<T>>;
  columns: Column<T>[];
  rowKey: (row: T) => string;
  filters?: Filter[];
  /** Set only when the endpoint supports `q`. */
  searchLabel?: string;
}) {
  const t = useTranslations('table');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<Record<string, string>>(() =>
    Object.fromEntries(filters.map((f) => [f.name, f.initial ?? '']))
  );
  const q = useDeferredValue(search.trim());
  const query: ListQuery = {
    page,
    page_size: PAGE_SIZE,
    ...Object.fromEntries(Object.entries(chosen).filter(([, value]) => value)),
    ...(q && { q })
  };
  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: [...queryKey, query],
    queryFn: () => fetchPage(query),
    placeholderData: (prev) => prev
  });
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));

  return (
    <div className='space-y-3'>
      {(searchLabel || filters.length > 0) && (
        <div className='flex flex-wrap items-center gap-2'>
          {searchLabel && (
            <Input
              type='search'
              className='w-full sm:w-72'
              placeholder={searchLabel}
              aria-label={searchLabel}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          )}
          {filters.map((f) => (
            <NativeSelect
              key={f.name}
              aria-label={f.label}
              value={chosen[f.name]}
              onChange={(e) => {
                setChosen({ ...chosen, [f.name]: e.target.value });
                setPage(1);
              }}
            >
              <NativeSelectOption value=''>{`${f.label} : ${t('all')}`}</NativeSelectOption>
              {f.options.map((o) => (
                <NativeSelectOption key={o.value} value={o.value}>
                  {o.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          ))}
        </div>
      )}
      <div className='rounded-md border'>
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.header}>{c.header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={columns.length}>{t('loading')}</TableCell>
              </TableRow>
            )}
            {isError && (
              <TableRow>
                <TableCell colSpan={columns.length} className='text-destructive'>
                  {error instanceof ApiError && error.status === 403 ? t('forbidden') : t('error')}
                </TableCell>
              </TableRow>
            )}
            {data?.results.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} className='text-muted-foreground'>
                  {t('empty')}
                </TableCell>
              </TableRow>
            )}
            {data?.results.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((c) => (
                  <TableCell key={c.header}>{c.cell(row)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className='flex items-center justify-between text-sm'>
        <span className='text-muted-foreground'>
          {t('total', { count: data?.count ?? 0 })} · {t('page', { page, pages })}
        </span>
        <div className='flex gap-2'>
          <Button
            variant='outline'
            size='sm'
            disabled={page <= 1 || isFetching}
            onClick={() => setPage((p) => p - 1)}
          >
            {t('previous')}
          </Button>
          <Button
            variant='outline'
            size='sm'
            disabled={page >= pages || isFetching}
            onClick={() => setPage((p) => p + 1)}
          >
            {t('next')}
          </Button>
        </div>
      </div>
    </div>
  );
}
