import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { SettingsList } from '@/features/settings-admin/settings-list';

export default async function PlatformSettingsPage() {
  const t = await getTranslations('settings');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <SettingsList />
    </PageContainer>
  );
}
