import { and, asc, eq, gte, inArray } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';

import { BookingForm } from '@/app/booking-form';
import { db } from '@/db';
import { cierresBar, horarios, reservas, zonas } from '@/db/schema';
import { getBar, nowMadrid } from '@/lib/bar';
import { parseDias } from '@/lib/dias';

export const metadata = { title: 'Modificar reserva' };

export default async function Modificar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { today, time } = nowMadrid();
  const [r] = await db.select().from(reservas).where(eq(reservas.id, id)).limit(1);
  if (!r) notFound();
  const [z, c, bar] = await Promise.all([
    db.select().from(zonas).where(eq(zonas.barId, r.barId)).orderBy(asc(zonas.orden)),
    db.select().from(cierresBar).where(and(eq(cierresBar.barId, r.barId), gte(cierresBar.fecha, today))).orderBy(asc(cierresBar.fecha)).limit(400),
    getBar(r.barId),
  ]);
  const h = z.length ? await db.select().from(horarios).where(inArray(horarios.zonaId, z.map((x) => x.id))).orderBy(asc(horarios.hora)) : [];
  if (r.estado === 'cancelada' || r.estado === 'rechazada' || r.estado === 'caducada') redirect(`/reserva/${id}`);
  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <h1 className="text-center font-display text-3xl font-semibold tracking-tight">Modificar reserva</h1>
      <p className="mt-1 text-center text-zinc-600">Cambia lo que necesites y guarda.</p>
      <BookingForm
        barId={r.barId}
        editar={{ id: r.id, fecha: r.fecha, hora: r.hora, zona: r.zona, comensales: r.comensales, nombre: r.nombreCliente, telefono: r.telefono, email: r.email }}
        zonas={z.map((x) => ({ id: x.id, nombre: x.nombre, dias: parseDias(x.dias) }))}
        horarios={h}
        today={today}
        nowTime={time}
        antelacion={bar.antelacionHoras}
        cerrados={c.map((x) => x.fecha)}
        diasCerrados={parseDias(bar.diasCerrados)}
      />
    </main>
  );
}
