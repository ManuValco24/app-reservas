import { redirect } from 'next/navigation';

import { AdminTabs } from '@/app/admin/tabs';
import { InformeView } from '@/app/admin/informe/view';
import { AppPage } from '@/components/ui';
import { isAdmin } from '@/lib/admin';
import { currentSession } from '@/lib/auth';
import { nowMadrid } from '@/lib/bar';

export const metadata = { title: 'Informes de reservas' };

export default async function Informe() {
  const s = await currentSession();
  if (!s) redirect('/login');
  if (!isAdmin(s.user)) redirect('/');
  const { today } = nowMadrid();
  return (
    <AppPage title="Informes de reservas" description="Elige unas fechas, mira las estadísticas y descarga el historial en PDF.">
      <AdminTabs active="/admin/informe" />
      <InformeView today={today} />
    </AppPage>
  );
}
