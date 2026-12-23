import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { PlansTable } from '@/features/plans/plans-table';

export default async function Page() {
  const t = await getTranslations('plans');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <PlansTable />
    </PageContainer>
  );
}
