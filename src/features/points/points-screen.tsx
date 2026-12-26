'use client';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { Details } from '@/components/data/details';
import { Section } from '@/components/data/section';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useFeatures } from '@/hooks/use-features';
import { unwrap } from '@/lib/api/page';
import { upcomingApi } from '@/lib/api/upcoming';
import { usePointsReason } from './use-points-reason';

/** What the loyalty points in circulation represent, and where they came from. */
export function PointsScreen() {
  const t = useTranslations('points');
  const format = useFormatter();
  const reason = usePointsReason();
  const on = useFeatures()('points');
  const { data, isError } = useQuery({
    queryKey: ['admin', 'points'],
    enabled: on,
    queryFn: async () => unwrap(await upcomingApi.GET('/api/v1/admin/points/'))
  });
  if (!on) return <p className='text-muted-foreground'>{t('off')}</p>;
  if (isError) return <p className='text-destructive'>{t('loadError')}</p>;
  if (!data) return <p>…</p>;
  return (
    <div className='grid gap-8'>
      <Details
        rows={[
          [t('outstanding'), format.number(data.outstanding_points)],
          [t('holders'), format.number(data.holders)]
        ]}
      />
      <Section title={t('movements', { days: data.days })}>
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('reason')}</TableHead>
                <TableHead>{t('count')}</TableHead>
                <TableHead>{t('points')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.movements.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3}>{t('noMovement')}</TableCell>
                </TableRow>
              )}
              {data.movements.map((m) => (
                <TableRow key={m.reason}>
                  <TableCell>{reason(m.reason)}</TableCell>
                  <TableCell>{format.number(m.count)}</TableCell>
                  <TableCell>{format.number(m.points, { signDisplay: 'exceptZero' })}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>
    </div>
  );
}
