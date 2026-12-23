import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { StaffTable } from '@/features/staff/staff-tables';

export default async function Page() {
  const t = await getTranslations('staff');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <StaffTable />
    </PageContainer>
  );
}
