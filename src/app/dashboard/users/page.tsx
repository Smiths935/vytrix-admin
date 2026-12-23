import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { UsersTable } from '@/features/users-admin/users-table';

export default async function UsersPage() {
  const t = await getTranslations('users');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <UsersTable />
    </PageContainer>
  );
}
