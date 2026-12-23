import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { TicketsTable } from '@/features/tickets/tickets-table';

export default async function Page() {
  const t = await getTranslations('tickets');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <TicketsTable />
    </PageContainer>
  );
}
