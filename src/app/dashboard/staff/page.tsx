import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { TeamScreen } from '@/features/staff/team-screen';

export default async function Page() {
  const t = await getTranslations('staff');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <TeamScreen />
    </PageContainer>
  );
}
