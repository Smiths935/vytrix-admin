import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { ModerationScreen } from '@/features/moderation/moderation-screen';

export default async function Page() {
  const t = await getTranslations('moderation');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <ModerationScreen />
    </PageContainer>
  );
}
