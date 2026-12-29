'use client';
import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api/page';

/** Runs a staff action: success toast + refresh of `invalidate`, or the API message on failure. */
export function useStaffAction(invalidate: readonly (readonly unknown[])[]) {
  const t = useTranslations('action');
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      toast.success(t('done'));
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      return true;
    } catch (err) {
      toast.error((err instanceof ApiError && err.detail) || t('error'));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy };
}

/** Button that asks for confirmation, and for a reason when `withReason` is set. */
export function ActionDialog({
  label,
  title,
  description,
  destructive = false,
  withReason = false,
  ready = true,
  children,
  invalidate,
  onOpen,
  onConfirm
}: {
  label: string;
  title: string;
  description?: string;
  destructive?: boolean;
  withReason?: boolean;
  ready?: boolean;
  children?: ReactNode;
  invalidate: readonly (readonly unknown[])[];
  /** Lets the parent reset its own fields each time the dialog opens. */
  onOpen?: () => void;
  onConfirm: (reason: string) => Promise<unknown>;
}) {
  const t = useTranslations('action');
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const { run, busy } = useStaffAction(invalidate);

  async function confirm(e: React.SubmitEvent) {
    e.preventDefault();
    if (await run(() => onConfirm(reason.trim()))) setOpen(false);
  }

  return (
    <>
      <Button
        size='sm'
        variant='outline'
        onClick={() => {
          setReason('');
          onOpen?.();
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={confirm} className='grid gap-4'>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              {description && <DialogDescription>{description}</DialogDescription>}
            </DialogHeader>
            {children}
            {withReason && (
              <div className='grid gap-2'>
                <Label htmlFor='action-reason'>{t('reason')}</Label>
                <Textarea
                  id='action-reason'
                  required
                  maxLength={255}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
            )}
            <DialogFooter>
              <Button type='button' variant='outline' onClick={() => setOpen(false)}>
                {t('cancel')}
              </Button>
              <Button
                type='submit'
                variant={destructive ? 'destructive' : 'default'}
                disabled={busy || !ready || (withReason && !reason.trim())}
              >
                {t('confirm')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
