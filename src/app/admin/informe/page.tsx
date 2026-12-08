import { redirect } from 'next/navigation';

import { AdminTabs } from '@/app/admin/tabs';
import { InformeView } from '@/app/admin/informe/view';
import { AppPage } from '@/components/ui';
import { SinBar } from '@/app/admin/sin-bar';
import { miBar } from '@/lib/mibar';
import { nowMadrid } from '@/lib/bar';

export const metadata = { title: 'Informes de reservas' };

export default async function Informe() {
  const m = await miBar();
  if (!m) redirect('/login');
  if (!m.bar) return <SinBar />;
  const bar = m.bar;
  const { today } = nowMadrid();
  return (
    <AppPage title="Informes de reservas" description="Elige unas fechas, mira las estadísticas y descarga el historial en PDF.">
      <AdminTabs active="/admin/informe" />
      <InformeView today={today} />
    </AppPage>
  );
}
