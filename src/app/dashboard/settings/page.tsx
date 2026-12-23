import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { AppearanceSettings } from '@/features/settings/components/appearance-settings';

export default async function Page() {
  const t = await getTranslations('preferences');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <AppearanceSettings />
    </PageContainer>
  );
}
