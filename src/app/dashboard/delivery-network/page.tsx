import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { DeliveryNetworkScreen } from '@/features/delivery-network/delivery-network-screen';

export default async function Page() {
  const t = await getTranslations('network');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <DeliveryNetworkScreen />
    </PageContainer>
  );
}
