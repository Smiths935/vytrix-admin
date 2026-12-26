'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useStaffAction } from '@/components/data/action-dialog';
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
import { staffMeQuery } from '@/features/auth/api';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Setting = components['schemas']['Setting'] & {
  // Sent by vytrix-api since 2026-12-26; absent from an older API, which then decides alone.
  nullable?: boolean;
  minimum?: number;
};

const canBeEmpty = (s: Setting) => s.nullable ?? s.default === null;

/** Text sent back to the API as the setting's own type; throws when it does not fit. */
function parse(raw: string, type: string): unknown {
  const text = raw.trim();
  const int = (value: string) => {
    if (!/^\d+$/.test(value.trim())) throw new Error('not an integer');
    return Number(value);
  };
  if (type === 'bool') return text === 'true';
  // Empty = rule disabled; the API refuses it on settings that must have a value.
  if (text === '') return null;
  if (type === 'int') return int(text);
  if (type === 'int_list') return text.split(',').map(int);
  if (type === 'url') return text;
  return text.replace(',', '.');
}

function toDraft(value: unknown) {
  if (value === null || value === undefined) return '';
  return Array.isArray(value) ? value.join(', ') : String(value);
}

/** Admin-adjustable settings (withdrawal rules, delays, commissions...): never static (D-026). */
export function SettingsList() {
  const t = useTranslations('settings');
  const { run, busy } = useStaffAction([
    ['admin', 'settings'],
    // Tells which features are frozen: the menu follows at once.
    staffMeQuery.queryKey
  ]);
  const show = ({ value, type }: Setting) => {
    if (typeof value === 'boolean') return value ? t('yes') : t('no');
    return toDraft(value) || t(type === 'url' ? 'unsetUrl' : 'unset');
  };
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => unwrap(await api.GET('/api/v1/admin/settings/'))
  });

  async function save(s: Setting) {
    let value: unknown;
    try {
      value = parse(draft, s.type);
    } catch {
      toast.error(t('invalid'));
      return;
    }
    if (value === null && s.nullable === false) {
      toast.error(t('required'));
      return;
    }
    const { minimum } = s;
    if (minimum !== undefined && [value].flat().some((v) => typeof v === 'number' && v < minimum)) {
      toast.error(t('tooLow', { minimum }));
      return;
    }
    const saved = await run(async () =>
      unwrap(
        await api.PUT('/api/v1/admin/settings/{key}/', {
          params: { path: { key: s.key } },
          body: { value }
        })
      )
    );
    if (saved) setEditing(null);
  }

  return (
    <div className='rounded-md border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('key')}</TableHead>
            <TableHead>{t('label')}</TableHead>
            <TableHead>{t('value')}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && (
            <TableRow>
              <TableCell colSpan={4}>…</TableCell>
            </TableRow>
          )}
          {data?.map((s) => (
            <TableRow key={s.key}>
              <TableCell className='font-mono text-xs'>{s.key}</TableCell>
              <TableCell>{s.description}</TableCell>
              <TableCell>
                {editing === s.key ? (
                  s.type === 'bool' ? (
                    <NativeSelect
                      aria-label={s.description}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    >
                      <NativeSelectOption value='true'>{t('yes')}</NativeSelectOption>
                      <NativeSelectOption value='false'>{t('no')}</NativeSelectOption>
                    </NativeSelect>
                  ) : (
                    <Input
                      aria-label={s.description}
                      placeholder={canBeEmpty(s) ? t('unsetHelp') : undefined}
                      required={!canBeEmpty(s)}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  )
                ) : (
                  <span className='flex items-center gap-2'>
                    {show(s)}
                    {s.customized && <Badge variant='outline'>{t('customized')}</Badge>}
                  </span>
                )}
              </TableCell>
              <TableCell className='text-right'>
                {editing === s.key ? (
                  <span className='flex justify-end gap-2'>
                    <Button size='sm' disabled={busy} onClick={() => save(s)}>
                      {t('save')}
                    </Button>
                    <Button size='sm' variant='ghost' onClick={() => setEditing(null)}>
                      {t('cancel')}
                    </Button>
                  </span>
                ) : (
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => {
                      setEditing(s.key);
                      setDraft(toDraft(s.value));
                    }}
                  >
                    {t('edit')}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
