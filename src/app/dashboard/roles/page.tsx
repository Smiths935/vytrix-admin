import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { RolesTable } from '@/features/staff/staff-tables';

export default async function Page() {
  const t = await getTranslations('roles');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <RolesTable />
    </PageContainer>
  );
}
