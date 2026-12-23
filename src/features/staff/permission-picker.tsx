'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useCan } from '@/hooks/use-can';
import { permissionsQuery, type Permission } from './api';

function byModule(permissions: Permission[]) {
  const groups = new Map<string, Permission[]>();
  for (const p of permissions) groups.set(p.module, [...(groups.get(p.module) ?? []), p]);
  return [...groups];
}

/** Rights of a role, grouped by module. Nobody can grant a right they do not have. */
export function PermissionPicker({
  value,
  onChange,
  readOnly = false
}: {
  value: string[];
  onChange?: (codes: string[]) => void;
  readOnly?: boolean;
}) {
  const t = useTranslations('permissions');
  const can = useCan();
  const { data = [] } = useQuery(permissionsQuery);
  const shown = readOnly ? data.filter((p) => value.includes(p.code)) : data;

  return (
    <div className='grid max-h-[50vh] gap-4 overflow-y-auto pr-1'>
      {byModule(shown).map(([module, permissions]) => (
        <fieldset key={module} className='grid gap-2'>
          <legend className='text-muted-foreground mb-2 text-xs font-medium'>
            {t.has(`module.${module}`) ? t(`module.${module}`) : module}
          </legend>
          {permissions.map(({ code, description }) => {
            const label = t.has(code) ? t(code) : description;
            if (readOnly) {
              return (
                <p key={code} className='text-sm'>
                  {label}
                </p>
              );
            }
            const id = `permission-${code}`;
            const checked = value.includes(code);
            return (
              <div key={code} className='flex items-center gap-2'>
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={!can(code) && !checked}
                  onCheckedChange={(on) =>
                    onChange?.(on ? [...value, code] : value.filter((c) => c !== code))
                  }
                />
                <Label htmlFor={id} className='font-normal'>
                  {label}
                </Label>
              </div>
            );
          })}
        </fieldset>
      ))}
    </div>
  );
}
