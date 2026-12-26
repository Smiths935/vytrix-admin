'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { unwrap } from '@/lib/api/page';
import { upcomingApi, type SanctionInput } from '@/lib/api/upcoming';
import { CAUSES } from './causes';

const TYPES = ['warning', 'suspension'] as const;
type Type = (typeof TYPES)[number] | '';

/** Sanctions a seller; without a chosen type, the rule of the platform settings decides. */
export function SanctionButton({ user, email }: { user: string; email: string }) {
  const t = useTranslations('users');
  const ts = useTranslations('sanctions');
  const [cause, setCause] = useState<SanctionInput['cause']>('stock_out');
  const [type, setType] = useState<Type>('');
  const [comment, setComment] = useState('');
  return (
    <ActionDialog
      label={t('sanction')}
      title={t('sanction')}
      description={`${email}. ${t('sanctionHelp')}`}
      destructive
      invalidate={[
        ['admin', 'users'],
        ['admin', 'sanctions']
      ]}
      onOpen={() => {
        setCause('stock_out');
        setType('');
        setComment('');
      }}
      onConfirm={async () =>
        unwrap(
          await upcomingApi.POST('/api/v1/admin/sanctions/', {
            body: {
              seller: user,
              cause,
              ...(type && { type }),
              ...(comment.trim() && { comment: comment.trim() })
            }
          })
        )
      }
    >
      <div className='grid gap-2'>
        <Label htmlFor='sanction-cause'>{ts('cause')}</Label>
        <NativeSelect
          id='sanction-cause'
          value={cause}
          onChange={(e) => setCause(e.target.value as SanctionInput['cause'])}
        >
          {CAUSES.map((c) => (
            <NativeSelectOption key={c} value={c}>
              {ts(`causes.${c}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='sanction-type'>{ts('type')}</Label>
        <NativeSelect
          id='sanction-type'
          value={type}
          onChange={(e) => setType(e.target.value as Type)}
        >
          <NativeSelectOption value=''>{ts('automaticType')}</NativeSelectOption>
          {TYPES.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {ts(`types.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='sanction-comment'>{ts('commentLabel')}</Label>
        <Textarea
          id='sanction-comment'
          maxLength={255}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
    </ActionDialog>
  );
}
