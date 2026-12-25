'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { parseAsString, useQueryState } from 'nuqs';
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
import { emailsQuery } from './api';
import { EmailEditor } from './email-editor';

/** Lower case without accents, so that "verifie" finds "Vérifié". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Every e-mail Vytrix sends; one opened at a time (`?mail=`). */
export function EmailsScreen() {
  const t = useTranslations('emails');
  const locale = useLocale();
  const [search, setSearch] = useState('');
  const [code, setCode] = useQueryState('mail', parseAsString.withOptions({ history: 'push' }));
  const { data, isLoading, isError } = useQuery(emailsQuery);

  const opened = data?.find((mail) => mail.code === code);
  if (opened) return <EmailEditor key={opened.code} mail={opened} onClose={() => setCode(null)} />;

  const title = (mail: { title_fr: string; title_en: string }) =>
    locale === 'en' ? mail.title_en : mail.title_fr;
  const wanted = plain(search.trim());
  const shown = data?.filter((mail) => plain(`${mail.label} ${title(mail)}`).includes(wanted));
  return (
    <div className='grid gap-4'>
      <Input
        type='search'
        aria-label={t('search')}
        placeholder={t('search')}
        className='max-w-sm'
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className='overflow-x-auto rounded-md border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('name')}</TableHead>
              <TableHead>{t('subject')}</TableHead>
              <TableHead>{t('text')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {(isLoading || isError || shown?.length === 0) && (
              <TableRow>
                <TableCell colSpan={4}>
                  {isLoading ? '…' : isError ? t('loadError') : t('empty')}
                </TableCell>
              </TableRow>
            )}
            {shown?.map((mail) => (
              <TableRow key={mail.code}>
                <TableCell className='font-medium'>{mail.label}</TableCell>
                <TableCell>{title(mail)}</TableCell>
                <TableCell>
                  <Badge variant={mail.customized ? 'secondary' : 'outline'}>
                    {mail.customized ? t('customized') : t('original')}
                  </Badge>
                </TableCell>
                <TableCell className='text-right'>
                  <Button size='sm' variant='outline' onClick={() => setCode(mail.code)}>
                    {t('edit')}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
