import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { ShopsTable } from '@/features/shops/shops-table';

export default async function Page() {
  const t = await getTranslations('shops');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <ShopsTable />
    </PageContainer>
  );
}
