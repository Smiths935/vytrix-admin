import type { ReactNode } from 'react';
import { Attachments, type StaffFile } from './attachments';

/** Two-column list of labelled facts, used at the top of the detail dialogs. */
export function Details({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className='grid grid-cols-[auto_1fr] gap-x-4 gap-y-1'>
      {rows.map(([label, value]) => (
        <div key={label} className='contents'>
          <dt className='text-muted-foreground'>{label}</dt>
          <dd className='break-words'>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface ThreadMessage {
  id: string;
  author: string;
  body: string;
  date: string;
  staff?: boolean;
  /** Files joined to the message, as sent by the API. */
  attachments?: StaffFile[];
}

export function MessageThread({ messages }: { messages: ThreadMessage[] }) {
  return (
    <ul className='grid gap-2'>
      {messages.map((m) => (
        <li
          key={m.id}
          className={`max-w-[85%] rounded-lg p-3 ${m.staff ? 'bg-secondary ml-auto' : 'bg-muted'}`}
        >
          <p className='text-muted-foreground mb-1 text-xs'>
            {m.author} · {m.date}
          </p>
          <p className='mb-2 break-words whitespace-pre-wrap last:mb-0'>{m.body}</p>
          <Attachments files={m.attachments} />
        </li>
      ))}
    </ul>
  );
}
