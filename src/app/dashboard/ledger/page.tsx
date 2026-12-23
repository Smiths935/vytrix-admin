import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { LedgerScreen } from '@/features/finance/ledger-screen';

export default async function Page() {
  const t = await getTranslations('ledger');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <LedgerScreen />
    </PageContainer>
  );
}
