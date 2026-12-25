import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { StatusesScreen } from '@/features/statuses/statuses-screen';

export default async function Page() {
  const t = await getTranslations('statuses');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <StatusesScreen />
    </PageContainer>
  );
}
