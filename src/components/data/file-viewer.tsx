'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

/** HEIC (iPhone) is accepted by the API but most browsers cannot show it. */
const SHOWN_IMAGES = ['image/jpeg', 'image/png', 'image/webp'];
type View = { url: string; mime: string } | 'loading' | 'error' | null;

/**
 * Private file, decrypted by vytrix-api. Loaded only on demand because every opening is written
 * to the audit log; kept in memory and released when the dialog closes.
 */
export function FileViewer({ name, path }: { name: string; path: string }) {
  const t = useTranslations('files');
  const [view, setView] = useState<View>(null);
  const loaded = view && typeof view === 'object' ? view : null;
  const url = loaded?.url;

  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  async function load() {
    setView('loading');
    try {
      const res = await fetch(`/api/backend${path}`);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      setView({ url: URL.createObjectURL(blob), mime: blob.type });
    } catch {
      setView('error');
    }
  }

  return (
    <div className='rounded-md border p-3'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-medium'>{name}</span>
        {!loaded && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            aria-label={t('openNamed', { name })}
            disabled={view === 'loading'}
            onClick={load}
          >
            {t('open')}
          </Button>
        )}
      </div>
      {view === 'error' && (
        <p role='alert' className='text-destructive mt-2'>
          {t('error')}
        </p>
      )}
      {loaded && (
        <div className='mt-3'>
          {SHOWN_IMAGES.includes(loaded.mime) ? (
            // oxlint-disable-next-line nextjs/no-img-element -- in-memory blob, never optimised or cached
            <img src={loaded.url} alt={name} className='max-h-[60vh] w-full object-contain' />
          ) : loaded.mime === 'application/pdf' ? (
            <iframe src={loaded.url} title={name} className='h-[60vh] w-full' />
          ) : loaded.mime.startsWith('video/') ? (
            // oxlint-disable-next-line jsx-a11y/media-has-caption -- filmed by a customer, no captions exist
            <video src={loaded.url} controls className='max-h-[60vh] w-full' />
          ) : (
            <p>
              {t('unsupported')}{' '}
              <a href={loaded.url} download={name} className='underline'>
                {t('download')}
              </a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
