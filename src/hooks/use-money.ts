'use client';
import { useFormatter } from 'next-intl';

/** Amounts are whole CFA francs everywhere in vytrix-api. */
export function useMoney() {
  const format = useFormatter();
  return (xaf: number) => `${format.number(xaf)} FCFA`;
}
