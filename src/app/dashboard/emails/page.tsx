import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { EmailsScreen } from '@/features/emails/emails-screen';

export default async function EmailsPage() {
  const t = await getTranslations('emails');
  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <EmailsScreen />
    </PageContainer>
  );
}
