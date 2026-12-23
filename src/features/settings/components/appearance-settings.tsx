'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { Icons } from '@/components/icons';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useSidebar } from '@/components/ui/sidebar';

const MODES = [
  { value: 'light', icon: Icons.sun },
  { value: 'dark', icon: Icons.moon },
  { value: 'system', icon: Icons.laptop }
] as const;

// next-themes only knows the mode in the browser; render no selection on the server
const subscribeNoop = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

/** Applies instantly and is remembered on this device: there is nothing to save. */
export function AppearanceSettings() {
  const t = useTranslations('preferences');
  const { theme, setTheme } = useTheme();
  const { open, setOpen } = useSidebar();
  const mounted = useMounted();

  return (
    <div className='flex max-w-2xl flex-col gap-6'>
      <FieldSet>
        <FieldLegend variant='label'>{t('mode')}</FieldLegend>
        <RadioGroup
          value={mounted ? (theme ?? 'system') : ''}
          onValueChange={(value) => setTheme(String(value))}
          className='sm:grid-cols-3'
        >
          {MODES.map(({ value, icon: Icon }) => (
            <FieldLabel key={value} htmlFor={`mode-${value}`}>
              <Field orientation='horizontal'>
                <FieldContent className='flex-row items-center gap-2'>
                  <Icon className='text-muted-foreground size-4' />
                  <FieldTitle>{t(value)}</FieldTitle>
                </FieldContent>
                <RadioGroupItem id={`mode-${value}`} value={value} />
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend variant='label'>{t('sidebar')}</FieldLegend>
        <FieldDescription>{t('sidebarHelp')}</FieldDescription>
        <RadioGroup
          value={open ? 'expanded' : 'collapsed'}
          onValueChange={(value) => setOpen(value === 'expanded')}
          className='sm:grid-cols-2'
        >
          {(['expanded', 'collapsed'] as const).map((value) => (
            <FieldLabel key={value} htmlFor={`sidebar-${value}`}>
              <Field orientation='horizontal'>
                <FieldTitle>{t(value)}</FieldTitle>
                <RadioGroupItem id={`sidebar-${value}`} value={value} />
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
      </FieldSet>
    </div>
  );
}
