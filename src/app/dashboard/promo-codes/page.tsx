import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { PromoCodesTable } from '@/features/marketing/promo-codes-table';

export default async function Page() {
  const t = await getTranslations('promoCodes');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <PromoCodesTable />
    </PageContainer>
  );
}
