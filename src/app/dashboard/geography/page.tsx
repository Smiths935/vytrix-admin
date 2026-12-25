import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { GeographyScreen } from '@/features/geography/geography-screen';

export default async function Page() {
  const t = await getTranslations('geography');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <GeographyScreen />
    </PageContainer>
  );
}
