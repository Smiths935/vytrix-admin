'use client';
import { useEffect } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase';

/** Keeps the httpOnly session cookie in step with the Firebase ID token (refreshed hourly). */
export function SessionSync() {
  useEffect(() => {
    return onIdTokenChanged(firebaseAuth(), async (user) => {
      if (!user) {
        await fetch('/api/session', { method: 'DELETE' });
        return;
      }
      const token = await user.getIdToken();
      await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
    });
  }, []);
  return null;
}
