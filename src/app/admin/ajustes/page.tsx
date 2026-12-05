import { redirect } from 'next/navigation';

import { SettingsForm } from '@/app/admin/ajustes/form';
import { AdminTabs } from '@/app/admin/tabs';
import { AppPage, Card } from '@/components/ui';
import { isAdmin } from '@/lib/admin';
import { getBar } from '@/lib/bar';
import { currentSession } from '@/lib/auth';

export const metadata = { title: 'Ajustes' };

export default async function Ajustes() {
  const s = await currentSession();
  if (!s) redirect('/login');
  if (!isAdmin(s.user)) redirect('/');
  const bar = await getBar();
  return (
    <AppPage title="Ajustes del bar">
      <AdminTabs active="/admin/ajustes" />
      <Card>
        <SettingsForm bar={bar} />
      </Card>
    </AppPage>
  );
}
