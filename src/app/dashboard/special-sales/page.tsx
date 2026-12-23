import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { SpecialSalesScreen } from '@/features/special-sales/special-sales-screen';

export default async function Page() {
  const t = await getTranslations('specialSales');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <SpecialSalesScreen />
    </PageContainer>
  );
}
