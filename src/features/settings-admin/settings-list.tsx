'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

type Setting = components['schemas']['Setting'];
const show = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));

function parse(raw: string, type: string): unknown {
  if (type === 'int') return Number.parseInt(raw, 10);
  if (type === 'bool') return raw === 'true';
  if (type === 'string') return raw;
  return JSON.parse(raw);
}

/** Admin-adjustable settings (withdrawal rules, delays, commissions...): never static (D-026). */
export function SettingsList() {
  const t = useTranslations('settings');
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/v1/admin/settings/');
      if (error || !data) throw new Error('settings');
      return data;
    }
  });

  async function save(s: Setting) {
    let value: unknown;
    try {
      value = parse(draft, s.type);
    } catch {
      toast.error(t('invalid'));
      return;
    }
    const { error } = await api.PUT('/api/v1/admin/settings/{key}/', {
      params: { path: { key: s.key } },
      body: { value }
    });
    if (error) toast.error(t('saveError'));
    else {
      toast.success(t('saved'));
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ['admin', 'settings'] });
    }
  }

  return (
    <div className='rounded-md border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('key')}</TableHead>
            <TableHead>{t('description')}</TableHead>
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
                  <Input value={draft} onChange={(e) => setDraft(e.target.value)} />
                ) : (
                  <span className='flex items-center gap-2'>
                    {show(s.value)}
                    {s.customized && <Badge variant='outline'>{t('customized')}</Badge>}
                  </span>
                )}
              </TableCell>
              <TableCell className='text-right'>
                {editing === s.key ? (
                  <span className='flex justify-end gap-2'>
                    <Button size='sm' onClick={() => save(s)}>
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
                      setDraft(show(s.value));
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
