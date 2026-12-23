'use client';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

const NEGATIVE = new Set(['suspended', 'deleted', 'rejected', 'failed', 'disputed', 'frozen']);
const WAITING = new Set([
  'pending',
  'submitted',
  'under_review',
  'open',
  'contested',
  'pending_payment',
  'awaiting_pickup',
  'awaiting_shipment',
  'requested',
  'unknown',
  'in_reconciliation'
]);

/** Status in the staff member's language, coloured by meaning. */
export function StatusBadge({ status }: { status?: string }) {
  const t = useTranslations('status');
  if (!status) return <>—</>;
  const variant = NEGATIVE.has(status)
    ? 'destructive'
    : WAITING.has(status)
      ? 'outline'
      : 'secondary';
  return <Badge variant={variant}>{t.has(status) ? t(status) : status}</Badge>;
}
