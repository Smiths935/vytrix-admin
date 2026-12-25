import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { ApplicationsScreen } from '@/features/applications/applications-screen';

export default async function Page() {
  const t = await getTranslations('applications');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <ApplicationsScreen />
    </PageContainer>
  );
}
