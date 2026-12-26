import type { components } from '@/lib/api/schema';

export const CAUSES: components['schemas']['CauseEnum'][] = [
  'stock_out',
  'missed_deadline',
  'claim_lost',
  'fraud'
];
