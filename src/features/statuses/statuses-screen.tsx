'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { StatusBadge } from '@/components/data/status-badge';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useStatus } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';
import { statusesQuery } from './api';

type LabelInput = components['schemas']['StatusLabelRequest'];

const KEYS = [statusesQuery.queryKey];

/** Wording and colour of each status. The codes and their order are the engine of the API. */
export function StatusesScreen() {
  const t = useTranslations('statuses');
  const locale = useLocale();
  const status = useStatus();
  const { data, isLoading, isError } = useQuery(statusesQuery);
  const [chosen, setChosen] = useState('order');
  const name = (resource: string) =>
    t.has(`resources.${resource}`) ? t(`resources.${resource}`) : resource;
  const current = data?.find((r) => r.resource === chosen);
  const fields: RecordField[] = [
    { name: 'label_fr', label: t('labelFr'), type: 'text', maxLength: 80 },
    { name: 'label_en', label: t('labelEn'), type: 'text', maxLength: 80 },
    { name: 'color', label: t('color'), type: 'color', optional: true, hint: t('colorHint') }
  ];

  return (
    <div className='grid gap-4'>
      <NativeSelect
        aria-label={t('resource')}
        value={chosen}
        onChange={(e) => setChosen(e.target.value)}
      >
        {(data ?? [])
          .map(({ resource }) => ({ resource, label: name(resource) }))
          .toSorted((a, b) => a.label.localeCompare(b.label))
          .map(({ resource, label }) => (
            <NativeSelectOption key={resource} value={resource}>
              {label}
            </NativeSelectOption>
          ))}
      </NativeSelect>
      {isLoading && <p className='text-muted-foreground'>…</p>}
      {isError && <p className='text-destructive'>{t('error')}</p>}
      {current && (
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('shown')}</TableHead>
                <TableHead>{t('code')}</TableHead>
                <TableHead>{t('next')}</TableHead>
                <TableHead>{t('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {current.statuses.map((s) => {
                const path = { resource: chosen, code: s.code };
                const { label } = status(chosen, s.code);
                return (
                  <TableRow key={s.code}>
                    <TableCell>
                      <StatusBadge status={s.code} resource={chosen} />
                    </TableCell>
                    <TableCell className='font-mono text-xs'>{s.code}</TableCell>
                    <TableCell className='whitespace-normal'>
                      {s.next.map((code) => status(chosen, code).label).join(', ') || '—'}
                    </TableCell>
                    <TableCell>
                      <div className='flex gap-2'>
                        <RecordDialog<LabelInput>
                          key={`${chosen}-${s.code}`}
                          label={t('edit')}
                          title={t('editTitle', { name: label })}
                          fields={fields}
                          initial={{
                            label_fr: s.label_en ? s.label_fr : locale === 'fr' ? label : '',
                            label_en: s.label_en || (locale === 'en' ? label : ''),
                            color: s.color
                          }}
                          invalidate={KEYS}
                          onSave={async (body) =>
                            unwrap(
                              await api.PUT('/api/v1/admin/statuses/{resource}/{code}/', {
                                params: { path },
                                body
                              })
                            )
                          }
                        />
                        {s.label_en && (
                          <ActionDialog
                            label={t('reset')}
                            title={t('resetTitle', { name: label })}
                            description={t('resetHelp')}
                            invalidate={KEYS}
                            onConfirm={async () =>
                              unwrap(
                                await api.DELETE('/api/v1/admin/statuses/{resource}/{code}/', {
                                  params: { path }
                                })
                              )
                            }
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
