import { redirect } from 'next/navigation';

import { SettingsForm } from '@/app/admin/ajustes/form';
import { AdminTabs } from '@/app/admin/tabs';
import { siteUrl } from '@/lib/seo';
import { AppPage, Card } from '@/components/ui';
import { SinBar } from '@/app/admin/sin-bar';
import { miBar } from '@/lib/mibar';

export const metadata = { title: 'Ajustes' };

export default async function Ajustes() {
  const m = await miBar();
  if (!m) redirect('/login');
  if (!m.bar) return <SinBar />;
  const bar = m.bar;
  return (
    <AppPage title="Ajustes del bar">
      <AdminTabs active="/admin/ajustes" />
      <Card>
        <SettingsForm origin={(await siteUrl()).replace(/^https?:\/\/dev-server\.invalid$/, '')} bar={bar} />
      </Card>
    </AppPage>
  );
}
