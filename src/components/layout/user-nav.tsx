'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { signOut } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { staffMeQuery } from '@/features/auth/api';
import { firebaseAuth } from '@/lib/firebase';

export function UserNav() {
  const t = useTranslations('auth');
  const { data } = useQuery(staffMeQuery);
  async function onSignOut() {
    await signOut(firebaseAuth());
    await fetch('/api/session', { method: 'DELETE' });
    window.location.assign('/login');
  }
  return (
    <div className='flex items-center gap-2'>
      {data && (
        <span className='text-muted-foreground hidden text-xs lg:block'>
          {data.email} · {data.role}
        </span>
      )}
      <Button variant='ghost' size='sm' onClick={onSignOut}>
        {t('signOut')}
      </Button>
    </div>
  );
}
