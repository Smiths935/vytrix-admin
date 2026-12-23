import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { OverviewScreen } from '@/features/overview/overview-screen';

export default async function Page() {
  const t = await getTranslations('overview');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <OverviewScreen />
    </PageContainer>
  );
}
