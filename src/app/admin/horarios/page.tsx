import { asc } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { AdminTabs } from '@/app/admin/tabs';
import { NuevaZona } from '@/app/admin/horarios/nueva-zona';
import { ZonaEditor } from '@/app/admin/horarios/editor';
import { AppPage } from '@/components/ui';
import { db } from '@/db';
import { horarios, zonas } from '@/db/schema';
import { isAdmin } from '@/lib/admin';
import { currentSession } from '@/lib/auth';
import { parseDias } from '@/lib/dias';

export const metadata = { title: 'Zonas y horas' };

export default async function Horarios() {
  const s = await currentSession();
  if (!s) redirect('/login');
  if (!isAdmin(s.user)) redirect('/');
  const [z, h] = await Promise.all([
    db.select().from(zonas).orderBy(asc(zonas.orden)),
    db.select().from(horarios).orderBy(asc(horarios.hora)),
  ]);
  return (
    <AppPage title="Zonas y horas" description="Elige en qué días se puede reservar cada zona y a qué horas.">
      <AdminTabs active="/admin/horarios" />
      {z.map((zona) => (
        <ZonaEditor key={`${zona.id}-${zona.nombre}`} zona={{ id: zona.id, nombre: zona.nombre, dias: parseDias(zona.dias) }} horas={h.filter((x) => x.zonaId === zona.id)} />
      ))}
      <NuevaZona zonas={z.map((x) => ({ id: x.id, nombre: x.nombre }))} />
    </AppPage>
  );
}
