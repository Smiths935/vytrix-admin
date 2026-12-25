'use client';
import { useTranslations } from 'next-intl';
import { FileViewer } from './file-viewer';

/** Photo, video or PDF joined to a claim, a return or a message; untyped in the API schema. */
export interface StaffFile {
  id: string;
  mime: string;
  /** API path that serves the content to staff. */
  file: string;
  /** Returns only: photo taken when sending or when receiving the parcel. */
  stage?: string;
}

/** Files of a record, each one opened on demand. Shows nothing when there is none. */
export function Attachments({ files, title }: { files: unknown; title?: string }) {
  const t = useTranslations('files');
  const list = (files ?? []) as StaffFile[];
  if (list.length === 0) return null;

  function name(file: StaffFile, index: number) {
    const kind = file.mime.startsWith('image/')
      ? 'image'
      : file.mime.startsWith('video/')
        ? 'video'
        : 'document';
    const base = t(`kinds.${kind}`, { number: index + 1 });
    return file.stage && t.has(`stages.${file.stage}`)
      ? `${base} · ${t(`stages.${file.stage}`)}`
      : base;
  }

  return (
    <div className='grid gap-2'>
      {title && <h3 className='font-medium'>{title}</h3>}
      {list.map((file, index) => (
        <FileViewer key={file.id} name={name(file, index)} path={file.file} />
      ))}
    </div>
  );
}
