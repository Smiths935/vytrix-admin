import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { ClaimsScreen } from '@/features/claims/claims-screen';

export default async function Page() {
  const t = await getTranslations('claims');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <ClaimsScreen />
    </PageContainer>
  );
}
