'use client';
import { useTranslations } from 'next-intl';
import type { components } from '@/lib/api/schema';
import { FileViewer } from './file-viewer';

/** Photo, video or PDF. Those of a return also tell when they were taken. */
export type StaffFile = components['schemas']['StaffMedia'] &
  Partial<Pick<components['schemas']['StaffReturnMedia'], 'stage'>>;

/** Files of a record, each one opened on demand. Shows nothing when there is none. */
export function Attachments({ files, title }: { files?: readonly StaffFile[]; title?: string }) {
  const t = useTranslations('files');
  if (!files?.length) return null;

  function name(file: StaffFile, index: number) {
    const kind = file.mime.startsWith('image/')
      ? 'image'
      : file.mime.startsWith('video/')
        ? 'video'
        : 'document';
    const base = t(`kinds.${kind}`, { number: index + 1 });
    return file.stage ? `${base} · ${t(`stages.${file.stage}`)}` : base;
  }

  return (
    <div className='grid gap-2'>
      {title && <h3 className='font-medium'>{title}</h3>}
      {files.map((file, index) => (
        <FileViewer key={file.id} name={name(file, index)} path={file.file} />
      ))}
    </div>
  );
}
