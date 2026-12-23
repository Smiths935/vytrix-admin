import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { InspectionsTable } from '@/features/inspections/inspections-table';

export default async function Page() {
  const t = await getTranslations('inspections');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <InspectionsTable />
    </PageContainer>
  );
}
