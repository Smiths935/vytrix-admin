'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { useStaffAction } from '@/components/data/action-dialog';
import { MessageThread } from '@/components/data/details';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { StatusBadge } from '@/components/data/status-badge';
import { StatusHistory } from '@/components/data/status-history';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { staffMeQuery } from '@/features/auth/api';
import { OrderButton } from '@/features/orders/order-dialog';
import { useStatusOptions } from '@/hooks/use-status';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type Ticket = components['schemas']['StaffTicket'];

const KEY = ['admin', 'tickets'] as const;

function TicketDialog({ initial, onClose }: { initial: Ticket; onClose: () => void }) {
  const t = useTranslations('tickets');
  const format = useFormatter();
  const [ticket, setTicket] = useState(initial);
  const [body, setBody] = useState('');
  const { run, busy } = useStaffAction([KEY]);
  const { data: me } = useQuery(staffMeQuery);

  async function reply(e: React.SubmitEvent) {
    e.preventDefault();
    await run(async () => {
      const message = unwrap(
        await api.POST('/api/v1/admin/tickets/{id}/reply/', {
          params: { path: { id: ticket.id } },
          body: { body: body.trim() }
        })
      );
      setTicket({
        ...ticket,
        current_status: 'pending',
        messages: [...ticket.messages, { ...message, attachments: [] }]
      });
      setBody('');
    });
  }

  async function take() {
    await run(async () =>
      setTicket(
        unwrap(
          await api.POST('/api/v1/admin/tickets/{id}/assign/', {
            params: { path: { id: ticket.id } },
            body: {}
          })
        )
      )
    );
  }

  async function resolve() {
    const ok = await run(async () =>
      unwrap(
        await api.POST('/api/v1/admin/tickets/{id}/resolve/', {
          params: { path: { id: ticket.id } }
        })
      )
    );
    if (ok) onClose();
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{ticket.subject}</DialogTitle>
          <DialogDescription>{ticket.user_email}</DialogDescription>
        </DialogHeader>
        <div className='flex flex-wrap items-center gap-2'>
          <StatusBadge status={ticket.current_status} resource='supportticket' />
          {ticket.order && (
            <OrderButton id={ticket.order.id} label={ticket.order_number ?? undefined} />
          )}
          {ticket.current_status !== 'resolved' && ticket.assigned_to?.id !== me?.id && (
            <Button size='sm' variant='outline' disabled={busy} onClick={take}>
              {t('take')}
            </Button>
          )}
          {ticket.current_status !== 'resolved' && (
            <Button size='sm' variant='outline' disabled={busy} onClick={resolve}>
              {t('resolve')}
            </Button>
          )}
        </div>
        <MessageThread
          messages={ticket.messages.map((m) => ({
            id: m.id,
            author: t(`authors.${m.author_role}`),
            body: m.body,
            date: format.dateTime(new Date(m.created_at), {
              dateStyle: 'short',
              timeStyle: 'short'
            }),
            staff: m.author_role === 'staff',
            attachments: m.attachments
          }))}
        />
        {ticket.current_status !== 'resolved' ? (
          <form onSubmit={reply} className='grid gap-2'>
            <Label htmlFor='ticket-reply'>{t('reply')}</Label>
            <Textarea id='ticket-reply' value={body} onChange={(e) => setBody(e.target.value)} />
            <Button type='submit' disabled={busy || !body.trim()}>
              {t('send')}
            </Button>
          </form>
        ) : (
          <p className='text-muted-foreground text-xs'>{t('closed')}</p>
        )}
        <StatusHistory resource='supportticket' id={ticket.id} />
      </DialogContent>
    </Dialog>
  );
}

export function TicketsTable() {
  const t = useTranslations('tickets');
  const format = useFormatter();
  const [current, setCurrent] = useState<Ticket | null>(null);
  const columns: Column<Ticket>[] = [
    {
      header: t('created'),
      cell: (k) =>
        format.dateTime(new Date(k.created_at), { dateStyle: 'short', timeStyle: 'short' })
    },
    { header: t('subject'), cell: (k) => k.subject },
    { header: t('category'), cell: (k) => k.category },
    { header: t('user'), cell: (k) => k.user_email },
    { header: t('assignedTo'), cell: (k) => k.assigned_to?.full_name || '—' },
    {
      header: t('status'),
      cell: (k) => <StatusBadge status={k.current_status} resource='supportticket' />
    },
    {
      header: t('actions'),
      cell: (k) => (
        <Button size='sm' variant='outline' onClick={() => setCurrent(k)}>
          {t('open')}
        </Button>
      )
    }
  ];
  return (
    <>
      <ResourceTable
        queryKey={KEY}
        rowKey={(k) => k.id}
        columns={columns}
        searchLabel={t('search')}
        filters={[
          {
            name: 'status',
            label: t('status'),
            initial: 'open',
            options: useStatusOptions('supportticket', ['open', 'pending', 'resolved'])
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/tickets/', { params: { query } }))
        }
      />
      {current && <TicketDialog initial={current} onClose={() => setCurrent(null)} />}
    </>
  );
}
