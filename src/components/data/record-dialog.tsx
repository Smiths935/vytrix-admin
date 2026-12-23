'use client';
import { useState } from 'react';
import { ActionDialog } from '@/components/data/action-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';

export interface RecordField {
  name: string;
  label: string;
  type: 'text' | 'integer' | 'switch' | 'select';
  options?: { value: string; label: string }[];
  /** An optional integer or select left empty is sent as null. */
  optional?: boolean;
}

type Value = string | number | boolean | null;

function toForm(fields: RecordField[], initial: Record<string, unknown>) {
  return Object.fromEntries(
    fields.map((f) => {
      const value = initial[f.name];
      return [f.name, f.type === 'switch' ? Boolean(value) : String(value ?? '')];
    })
  ) as Record<string, string | boolean>;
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
    const values: Record<string, Value> = {};
    for (const f of fields) {
      const value = form[f.name];
      if (value === '' && f.type !== 'text') values[f.name] = null;
      else values[f.name] = f.type === 'integer' ? Number(value) : value;
    }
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
            <div key={f.name} className='grid content-start gap-2'>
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
              {(f.type === 'text' || f.type === 'integer') && (
                <Input
                  id={id}
                  inputMode={f.type === 'integer' ? 'numeric' : undefined}
                  value={String(form[f.name])}
                  onChange={(e) =>
                    set(
                      f.name,
                      f.type === 'integer' ? e.target.value.replace(/\D/g, '') : e.target.value
                    )
                  }
                />
              )}
            </div>
          );
        })}
      </div>
    </ActionDialog>
  );
}
