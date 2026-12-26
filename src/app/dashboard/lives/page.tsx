import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { LivesScreen } from '@/features/lives/lives-screen';

export default async function Page() {
  const t = await getTranslations('lives');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <LivesScreen />
    </PageContainer>
  );
}
