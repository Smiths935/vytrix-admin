import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { PointsScreen } from '@/features/points/points-screen';

export default async function Page() {
  const t = await getTranslations('points');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <PointsScreen />
    </PageContainer>
  );
}
