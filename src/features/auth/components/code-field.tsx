import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Six-digit code of the authenticator app. */
export function CodeField({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations('auth');
  return (
    <div className='grid gap-2'>
      <Label htmlFor='code'>{t('mfaCode')}</Label>
      <Input
        id='code'
        inputMode='numeric'
        autoComplete='one-time-code'
        maxLength={6}
        required
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      />
    </div>
  );
}
