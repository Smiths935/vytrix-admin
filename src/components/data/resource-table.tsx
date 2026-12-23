'use client';
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

export const PAGE_SIZE = 20;

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
}

interface Page<T> {
  count: number;
  results: T[];
}

/** Paginated read-only table fed by a vytrix-api list endpoint (`page`, `page_size`). */
export function ResourceTable<T>({
  queryKey,
  fetchPage,
  columns,
  rowKey
}: {
  queryKey: readonly unknown[];
  fetchPage: (page: number, pageSize: number) => Promise<Page<T>>;
  columns: Column<T>[];
  rowKey: (row: T) => string;
}) {
  const t = useTranslations('table');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: [...queryKey, page],
    queryFn: () => fetchPage(page, PAGE_SIZE),
    placeholderData: (prev) => prev
  });
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));

  return (
    <div className='space-y-3'>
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
                  {t('error')}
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
