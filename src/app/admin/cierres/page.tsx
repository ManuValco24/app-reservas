import { asc, gte } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { AdminTabs } from '@/app/admin/tabs';
import { CierresEditor } from '@/app/admin/cierres/editor';
import { AppPage } from '@/components/ui';
import { db } from '@/db';
import { cierres } from '@/db/schema';
import { isAdmin } from '@/lib/admin';
import { currentSession } from '@/lib/auth';
import { nowMadrid } from '@/lib/bar';

export const metadata = { title: 'Días cerrados' };

export default async function Cierres() {
  const s = await currentSession();
  if (!s) redirect('/login');
  if (!isAdmin(s.user)) redirect('/');
  const today = nowMadrid().today;
  const rows = await db.select().from(cierres).where(gte(cierres.fecha, today)).orderBy(asc(cierres.fecha)).limit(200);
  return (
    <AppPage title="Días cerrados" description="En estos días los clientes no podrán reservar.">
      <AdminTabs active="/admin/cierres" />
      <CierresEditor rows={rows} today={today} />
    </AppPage>
  );
}
