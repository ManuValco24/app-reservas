import { asc, eq, inArray } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { AdminTabs } from '@/app/admin/tabs';
import { NuevaZona } from '@/app/admin/horarios/nueva-zona';
import { ZonaEditor } from '@/app/admin/horarios/editor';
import { AppPage } from '@/components/ui';
import { db } from '@/db';
import { horarios, zonas } from '@/db/schema';
import { SinBar } from '@/app/admin/sin-bar';
import { miBar } from '@/lib/mibar';
import { parseDias } from '@/lib/dias';

export const metadata = { title: 'Zonas y horas' };

export default async function Horarios() {
  const m = await miBar();
  if (!m) redirect('/login');
  if (!m.bar) return <SinBar />;
  const bar = m.bar;
  const z = await db.select().from(zonas).where(eq(zonas.barId, bar.id)).orderBy(asc(zonas.orden));
  const h = z.length ? await db.select().from(horarios).where(inArray(horarios.zonaId, z.map((x) => x.id))).orderBy(asc(horarios.hora)) : [];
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
