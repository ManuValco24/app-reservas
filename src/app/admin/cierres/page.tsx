import { and, asc, eq, gte } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { AdminTabs } from '@/app/admin/tabs';
import { CierresEditor } from '@/app/admin/cierres/editor';
import { AppPage } from '@/components/ui';
import { db } from '@/db';
import { cierresBar } from '@/db/schema';
import { SinBar } from '@/app/admin/sin-bar';
import { miBar } from '@/lib/mibar';
import { nowMadrid } from '@/lib/bar';

export const metadata = { title: 'Días cerrados' };

export default async function Cierres() {
  const m = await miBar();
  if (!m) redirect('/login');
  if (!m.bar) return <SinBar />;
  const bar = m.bar;
  const today = nowMadrid().today;
  const rows = await db.select({ fecha: cierresBar.fecha, motivo: cierresBar.motivo }).from(cierresBar).where(and(eq(cierresBar.barId, bar.id), gte(cierresBar.fecha, today))).orderBy(asc(cierresBar.fecha)).limit(200);
  return (
    <AppPage title="Días cerrados" description="En estos días los clientes no podrán reservar.">
      <AdminTabs active="/admin/cierres" />
      <CierresEditor rows={rows} today={today} />
    </AppPage>
  );
}
