'use client';
import { useState } from 'react';
import { ActionDialog } from '@/components/data/action-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { fromDoualaInput, toDoualaInput } from '@/lib/douala-time';
import { cn } from '@/lib/utils';

export interface RecordField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'integer' | 'decimal' | 'datetime' | 'color' | 'switch' | 'select';
  /** Short help under the field. */
  hint?: string;
  maxLength?: number;
  options?: { value: string; label: string }[];
  /** Left empty, sent as null (as an empty string for the text types). */
  optional?: boolean;
}

const INPUT_MODES: Partial<Record<RecordField['type'], 'numeric' | 'decimal'>> = {
  integer: 'numeric',
  decimal: 'decimal'
};

type Value = string | number | boolean | null;

/** The API reads linked records as `{ id, name… }` and writes them as their id. */
function linkId(value: unknown) {
  return value && typeof value === 'object' && 'id' in value ? value.id : value;
}

function toForm(fields: RecordField[], initial: Record<string, unknown>) {
  return Object.fromEntries(
    fields.map((f) => {
      const value = linkId(initial[f.name]);
      if (f.type === 'switch') return [f.name, Boolean(value)];
      if (f.type === 'datetime') return [f.name, value ? toDoualaInput(String(value)) : ''];
      return [f.name, String(value ?? '')];
    })
  ) as Record<string, string | boolean>;
}

function toValue({ type }: RecordField, value: string | boolean): Value {
  if (typeof value === 'boolean' || ['text', 'textarea', 'color'].includes(type)) return value;
  if (value === '') return null;
  if (type === 'integer') return Number(value);
  return type === 'datetime' ? fromDoualaInput(value) : value;
}

/** Keeps only the characters a numeric field accepts. */
function clean(type: RecordField['type'], value: string) {
  if (type === 'integer') return value.replace(/\D/g, '');
  return type === 'decimal' ? value.replace(',', '.').replace(/[^\d.-]/g, '') : value;
}

/** Create or edit dialog for the small reference tables (partners, zones, rates...). */
export function RecordDialog<T>({
  label,
  title,
  fields,
  initial,
  invalidate,
  onSave
}: {
  label: string;
  title: string;
  fields: RecordField[];
  initial: Partial<Record<string, unknown>>;
  invalidate: readonly (readonly unknown[])[];
  /** Receives one value per field, already converted to the type the API expects. */
  onSave: (values: T) => Promise<unknown>;
}) {
  const [form, setForm] = useState(() => toForm(fields, initial));
  const set = (name: string, value: string | boolean) => setForm({ ...form, [name]: value });
  const ready = fields.every((f) => f.optional || form[f.name] !== '');

  async function save() {
    const values = Object.fromEntries(fields.map((f) => [f.name, toValue(f, form[f.name])]));
    await onSave(values as T);
  }

  return (
    <ActionDialog
      label={label}
      title={title}
      ready={ready}
      invalidate={invalidate}
      onOpen={() => setForm(toForm(fields, initial))}
      onConfirm={save}
    >
      <div className='grid gap-3 sm:grid-cols-2'>
        {fields.map((f) => {
          const id = `record-${f.name}`;
          return (
            <div
              key={f.name}
              className={cn('grid content-start gap-2', f.type === 'textarea' && 'sm:col-span-2')}
            >
              <Label htmlFor={id}>{f.label}</Label>
              {f.type === 'switch' && (
                <Switch
                  id={id}
                  checked={form[f.name] === true}
                  onCheckedChange={(checked) => set(f.name, checked)}
                />
              )}
              {f.type === 'select' && (
                <NativeSelect
                  id={id}
                  value={String(form[f.name])}
                  onChange={(e) => set(f.name, e.target.value)}
                >
                  <NativeSelectOption value=''>—</NativeSelectOption>
                  {f.options?.map((o) => (
                    <NativeSelectOption key={o.value} value={o.value}>
                      {o.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
              {f.type === 'textarea' && (
                <Textarea
                  id={id}
                  maxLength={f.maxLength}
                  value={String(form[f.name])}
                  onChange={(e) => set(f.name, e.target.value)}
                />
              )}
              {f.type === 'color' && (
                <div className='flex gap-2'>
                  <Input
                    id={id}
                    placeholder='#RRGGBB'
                    maxLength={7}
                    value={String(form[f.name])}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                  <input
                    type='color'
                    aria-label={f.label}
                    className='h-9 w-12 shrink-0 cursor-pointer rounded-md border'
                    value={
                      /^#[\da-f]{6}$/i.test(String(form[f.name])) ? String(form[f.name]) : '#888888'
                    }
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                </div>
              )}
              {!['switch', 'select', 'textarea', 'color'].includes(f.type) && (
                <Input
                  id={id}
                  type={f.type === 'datetime' ? 'datetime-local' : 'text'}
                  inputMode={INPUT_MODES[f.type]}
                  maxLength={f.maxLength}
                  value={String(form[f.name])}
                  onChange={(e) => set(f.name, clean(f.type, e.target.value))}
                />
              )}
              {f.hint && <p className='text-muted-foreground text-xs'>{f.hint}</p>}
            </div>
          );
        })}
      </div>
    </ActionDialog>
  );
}
