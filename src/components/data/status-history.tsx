'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import { useStatus } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';

/** Who changed the status of a record, when and why. `resource` is the API's name for it. */
export function StatusHistory({ resource, id }: { resource: string; id: string }) {
  const t = useTranslations('statusHistory');
  const format = useFormatter();
  const can = useCan();
  const status = useStatus();
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'status-history', resource, id],
    enabled: open,
    // The status may have changed since the last opening.
    staleTime: 0,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/admin/status-history/{resource}/{id}/', {
          params: { path: { resource, id } }
        })
      )
  });
  if (!can('audit.view')) return null;
  return (
    <div className='grid justify-items-start gap-2'>
      <Button
        type='button'
        size='sm'
        variant='ghost'
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? t('hide') : t('show')}
      </Button>
      {open && isLoading && <p className='text-muted-foreground'>…</p>}
      {open && isError && <p className='text-destructive'>{t('error')}</p>}
      {open && data?.length === 0 && <p className='text-muted-foreground'>{t('empty')}</p>}
      {open && (
        <ol className='grid gap-1'>
          {data?.map((row) => (
            <li key={`${row.new_status}-${row.created_at}`}>
              <span className='text-muted-foreground'>
                {format.dateTime(new Date(row.created_at), {
                  dateStyle: 'short',
                  timeStyle: 'short'
                })}
              </span>{' '}
              · {status(resource, row.new_status).label} · {row.actor_email || t('system')}
              {row.comment && ` · ${row.comment}`}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
