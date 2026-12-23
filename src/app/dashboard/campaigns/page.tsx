import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { CampaignsTable } from '@/features/marketing/campaigns-table';

export default async function Page() {
  const t = await getTranslations('campaigns');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <CampaignsTable />
    </PageContainer>
  );
}
