'use client';
import { Badge } from '@/components/ui/badge';
import { useStatus } from '@/hooks/use-status';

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

/** Status in the staff member's language, coloured by meaning or by the colour an admin chose. */
export function StatusBadge({ status, resource }: { status?: string; resource?: string }) {
  const read = useStatus();
  if (!status) return <>—</>;
  const { label, color } = read(resource, status);
  if (color) {
    return (
      <Badge variant='outline' style={{ borderColor: color }}>
        <span aria-hidden className='size-2 rounded-full' style={{ backgroundColor: color }} />
        {label}
      </Badge>
    );
  }
  const variant = NEGATIVE.has(status)
    ? 'destructive'
    : WAITING.has(status)
      ? 'outline'
      : 'secondary';
  return <Badge variant={variant}>{label}</Badge>;
}
