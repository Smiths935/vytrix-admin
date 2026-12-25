'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { DeleteButton } from '@/components/data/delete-button';
import { RecordDialog, type RecordField } from '@/components/data/record-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { api } from '@/lib/api/client';
import { fetchAll, unwrap, type ListQuery } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type S = components['schemas'];
type ApplicationType = S['KycTypeAdmin'];
type Field = S['KycFieldAdmin'];
/** The list of choices is edited as one choice per line. */
type FieldForm = Omit<S['KycFieldAdminRequest'], 'kyc_type' | 'options'> & { choices: string };

const TYPES = ['admin', 'application-types'] as const;
const FIELDS = ['admin', 'application-fields'] as const;
const KINDS = ['document', 'text', 'number', 'choice'] as const;
const EFFECTS = ['none', 'seller_tier'] as const;

const fetchTypes = async (query: ListQuery) =>
  unwrap(await api.GET('/api/v1/admin/application-types/', { params: { query: query as never } }));

/** Who can apply for what: seller, rider, pickup point, or any other type the admins create. */
function Types() {
  const t = useTranslations('applications');
  const fields: RecordField[] = [
    { name: 'name_fr', label: t('nameFr'), type: 'text' },
    { name: 'name_en', label: t('nameEn'), type: 'text', optional: true },
    { name: 'code', label: t('code'), type: 'text', hint: t('codeHint') },
    { name: 'subject', label: t('subject'), type: 'text', hint: t('subjectHint') },
    { name: 'description', label: t('help'), type: 'textarea', optional: true },
    {
      name: 'on_approval',
      label: t('effect'),
      type: 'select',
      options: EFFECTS.map((value) => ({ value, label: t(`effects.${value}`) }))
    },
    { name: 'tier', label: t('tier'), type: 'integer', optional: true, hint: t('tierHint') },
    { name: 'sort_order', label: t('order'), type: 'integer' },
    { name: 'is_active', label: t('active'), type: 'switch' }
  ];
  const columns: Column<ApplicationType>[] = [
    { header: t('nameFr'), cell: (a) => a.name_fr },
    { header: t('nameEn'), cell: (a) => a.name_en || '—' },
    { header: t('code'), cell: (a) => <span className='font-mono text-xs'>{a.code}</span> },
    { header: t('effect'), cell: (a) => t(`effects.${a.on_approval ?? 'none'}`) },
    { header: t('tier'), cell: (a) => a.tier ?? '—' },
    {
      header: t('status'),
      cell: (a) => <StatusBadge status={a.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (a) => (
        <div className='flex gap-2'>
          <RecordDialog<S['KycTypeAdminRequest']>
            label={t('edit')}
            title={t('editTitle', { name: a.name_fr })}
            fields={fields}
            initial={a}
            invalidate={[TYPES]}
            onSave={async (body) =>
              unwrap(
                await api.PATCH('/api/v1/admin/application-types/{id}/', {
                  params: { path: { id: a.id } },
                  body
                })
              )
            }
          />
          <DeleteButton
            name={a.name_fr}
            invalidate={[TYPES, FIELDS]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/application-types/{id}/', {
                  params: { path: { id: a.id } }
                })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <Section
      title={t('types')}
      action={
        <RecordDialog<S['KycTypeAdminRequest']>
          label={t('addType')}
          title={t('addType')}
          fields={fields}
          initial={{ on_approval: 'none', sort_order: 0, is_active: true }}
          invalidate={[TYPES]}
          onSave={async (body) =>
            unwrap(await api.POST('/api/v1/admin/application-types/', { body }))
          }
        />
      }
    >
      <ResourceTable
        queryKey={TYPES}
        rowKey={(a) => a.id}
        columns={columns}
        fetchPage={fetchTypes}
      />
    </Section>
  );
}

const choicesOf = (field: Field) => ((field.options ?? []) as unknown[]).map(String);

function toInput({ choices, ...rest }: FieldForm) {
  const options = choices
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return { ...rest, options: rest.kind === 'choice' ? options : [] };
}

/** What a candidate must provide for one type of application. */
function TypeFields({ type }: { type: string }) {
  const t = useTranslations('applications');
  const fields: RecordField[] = [
    { name: 'label_fr', label: t('labelFr'), type: 'text' },
    { name: 'label_en', label: t('labelEn'), type: 'text', optional: true },
    { name: 'key', label: t('key'), type: 'text', hint: t('codeHint') },
    {
      name: 'kind',
      label: t('kind'),
      type: 'select',
      options: KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))
    },
    {
      name: 'choices',
      label: t('choices'),
      type: 'textarea',
      optional: true,
      hint: t('choicesHint')
    },
    { name: 'help_text', label: t('help'), type: 'textarea', optional: true },
    { name: 'sort_order', label: t('order'), type: 'integer' },
    { name: 'required', label: t('required'), type: 'switch' },
    { name: 'sensitive', label: t('sensitive'), type: 'switch', hint: t('sensitiveHint') },
    { name: 'is_active', label: t('active'), type: 'switch' }
  ];
  const columns: Column<Field>[] = [
    { header: t('labelFr'), cell: (f) => f.label_fr },
    { header: t('labelEn'), cell: (f) => f.label_en || '—' },
    { header: t('kind'), cell: (f) => t(`kinds.${f.kind}`) },
    { header: t('choices'), cell: (f) => choicesOf(f).join(', ') || '—' },
    { header: t('required'), cell: (f) => (f.required ? t('yes') : t('no')) },
    {
      header: t('status'),
      cell: (f) => <StatusBadge status={f.is_active ? 'active' : 'inactive'} />
    },
    {
      header: t('actions'),
      cell: (f) => (
        <div className='flex gap-2'>
          <RecordDialog<FieldForm>
            label={t('edit')}
            title={t('editTitle', { name: f.label_fr })}
            fields={fields}
            initial={{ ...f, choices: choicesOf(f).join('\n') }}
            invalidate={[FIELDS]}
            onSave={async (form) =>
              unwrap(
                await api.PATCH('/api/v1/admin/application-fields/{id}/', {
                  params: { path: { id: f.id } },
                  body: toInput(form)
                })
              )
            }
          />
          <DeleteButton
            name={f.label_fr}
            invalidate={[FIELDS]}
            onDelete={async () =>
              unwrap(
                await api.DELETE('/api/v1/admin/application-fields/{id}/', {
                  params: { path: { id: f.id } }
                })
              )
            }
          />
        </div>
      )
    }
  ];
  return (
    <div className='grid gap-3'>
      <div>
        <RecordDialog<FieldForm>
          label={t('addField')}
          title={t('addField')}
          fields={fields}
          initial={{ kind: 'document', sort_order: 0, required: true, is_active: true }}
          invalidate={[FIELDS]}
          onSave={async (form) =>
            unwrap(
              await api.POST('/api/v1/admin/application-fields/', {
                body: { ...toInput(form), kyc_type: type }
              })
            )
          }
        />
      </div>
      <ResourceTable
        queryKey={[...FIELDS, type]}
        rowKey={(f) => f.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(
            await api.GET('/api/v1/admin/application-fields/', {
              params: { query: { ...query, type } as never }
            })
          )
        }
      />
    </div>
  );
}

function Fields() {
  const t = useTranslations('applications');
  const locale = useLocale();
  const [chosen, setChosen] = useState('');
  const { data: types = [] } = useQuery({
    queryKey: [...TYPES, 'all'],
    queryFn: () => fetchAll(fetchTypes)
  });
  const current = types.some((a) => a.id === chosen) ? chosen : types[0]?.id;
  return (
    <Section title={t('fields')}>
      <div className='grid justify-items-start gap-2'>
        <Label htmlFor='application-type'>{t('fieldsOf')}</Label>
        <NativeSelect
          id='application-type'
          value={current ?? ''}
          onChange={(e) => setChosen(e.target.value)}
        >
          {types.map((a) => (
            <NativeSelectOption key={a.id} value={a.id}>
              {(locale === 'en' && a.name_en) || a.name_fr}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {current && <TypeFields key={current} type={current} />}
    </Section>
  );
}

export function ApplicationsScreen() {
  return (
    <div className='grid gap-8'>
      <Types />
      <Fields />
    </div>
  );
}
