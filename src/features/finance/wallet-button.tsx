'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { Details } from '@/components/data/details';
import { StatusBadge } from '@/components/data/status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { useCan } from '@/hooks/use-can';
import { useMoney } from '@/hooks/use-money';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';

/** Untyped object in the API schema. */
type Wallet = { balance_xaf: number; status: string };

/** Shows a user's wallet and lets authorised staff freeze or unfreeze it. */
export function WalletButton({ user, email }: { user: string; email: string }) {
  const t = useTranslations('wallet');
  const can = useCan();
  const money = useMoney();
  const [open, setOpen] = useState(false);
  const queryKey = ['admin', 'wallet', user];
  const { data, isError } = useQuery({
    queryKey,
    enabled: open,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/admin/users/{id}/wallet/', { params: { path: { id: user } } })
      ) as Wallet
  });
  if (!can('ledger.view')) return null;
  const freeze = data?.status === 'active';
  return (
    <>
      <Button type='button' size='sm' variant='outline' onClick={() => setOpen(true)}>
        {t('open')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('title')}</DialogTitle>
            <DialogDescription>{email}</DialogDescription>
          </DialogHeader>
          {isError && <p className='text-destructive'>{t('loadError')}</p>}
          {data && (
            <>
              <Details
                rows={[
                  [t('balance'), <strong key='b'>{money(data.balance_xaf)}</strong>],
                  [t('status'), <StatusBadge key='s' status={data.status} />]
                ]}
              />
              {can('wallet.freeze') && data.status !== 'closed' && (
                <div className='flex justify-end'>
                  <ActionDialog
                    label={freeze ? t('freeze') : t('unfreeze')}
                    title={freeze ? t('freeze') : t('unfreeze')}
                    description={freeze ? t('freezeHelp') : t('unfreezeHelp')}
                    destructive={freeze}
                    withReason
                    invalidate={[queryKey]}
                    onConfirm={async (reason) =>
                      unwrap(
                        await api.POST('/api/v1/admin/users/{id}/wallet/', {
                          params: { path: { id: user } },
                          body: { status: freeze ? 'frozen' : 'active', reason }
                        })
                      )
                    }
                  />
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
