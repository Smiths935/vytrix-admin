import { MaintenanceState } from '@/components/status-states';

export const metadata = {
  title: 'Down for maintenance'
};

// Point your maintenance switch here (for example a redirect in the dashboard layout behind an env flag).
export default function MaintenancePage() {
  return (
    <main className='flex min-h-dvh items-center justify-center p-6'>
      <MaintenanceState />
    </main>
  );
}
