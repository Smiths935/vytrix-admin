'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import type { components } from '@/lib/api/schema';

type KycDocument = components['schemas']['KycDocument'];
/** HEIC (iPhone) is accepted by the API but most browsers cannot show it. */
const SHOWN_IMAGES = ['image/jpeg', 'image/png', 'image/webp'];
type View = { url: string; mime: string } | 'loading' | 'error' | null;

/**
 * Identity document, decrypted by vytrix-api. Loaded only on demand because every opening is
 * written to the audit log; kept in memory and released when the dialog closes.
 */
export function DocumentViewer({ document }: { document: KycDocument }) {
  const t = useTranslations('kyc');
  const [view, setView] = useState<View>(null);
  const url = view && typeof view === 'object' ? view.url : null;

  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  async function load() {
    setView('loading');
    try {
      const res = await fetch(`/api/backend/api/v1/admin/kyc/documents/${document.id}/`);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      setView({ url: URL.createObjectURL(blob), mime: blob.type });
    } catch {
      setView('error');
    }
  }

  // Admins can define new kinds of documents: those only have their key.
  const key = `documents.${document.doc_type}`;
  const name = t.has(key) ? t(key) : document.doc_type;
  return (
    <div className='rounded-md border p-3'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-medium'>{name}</span>
        {!url && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={view === 'loading'}
            onClick={load}
          >
            {t('open')}
          </Button>
        )}
      </div>
      {view === 'error' && (
        <p role='alert' className='text-destructive mt-2'>
          {t('openError')}
        </p>
      )}
      {view && typeof view === 'object' && (
        <div className='mt-3'>
          {SHOWN_IMAGES.includes(view.mime) ? (
            // oxlint-disable-next-line nextjs/no-img-element -- in-memory blob, never optimised or cached
            <img src={view.url} alt={name} className='max-h-[60vh] w-full object-contain' />
          ) : view.mime === 'application/pdf' ? (
            <iframe src={view.url} title={name} className='h-[60vh] w-full' />
          ) : (
            <p>{t('unsupported')}</p>
          )}
        </div>
      )}
    </div>
  );
}
