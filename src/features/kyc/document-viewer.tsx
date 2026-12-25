'use client';
import { useTranslations } from 'next-intl';
import { FileViewer } from '@/components/data/file-viewer';
import type { components } from '@/lib/api/schema';

type KycDocument = components['schemas']['KycDocument'];

export function DocumentViewer({ document }: { document: KycDocument }) {
  const t = useTranslations('kyc');
  // Admins can define new kinds of documents: those only have their key.
  const key = `documents.${document.doc_type}`;
  return (
    <FileViewer
      name={t.has(key) ? t(key) : document.doc_type}
      path={`/api/v1/admin/kyc/documents/${document.id}/`}
    />
  );
}
