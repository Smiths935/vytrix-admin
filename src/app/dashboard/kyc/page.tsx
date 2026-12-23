import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { KycTable } from '@/features/kyc/kyc-table';

export default async function Page() {
  const t = await getTranslations('kyc');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <KycTable />
    </PageContainer>
  );
}
