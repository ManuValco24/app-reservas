import { asc, eq, gte } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';

import { BookingForm } from '@/app/booking-form';
import { db } from '@/db';
import { cierres, horarios, reservas, zonas } from '@/db/schema';
import { getBar, nowMadrid } from '@/lib/bar';
import { parseDias } from '@/lib/dias';

export const metadata = { title: 'Modificar reserva' };

export default async function Modificar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { today, time } = nowMadrid();
  const [[r], z, h, c, bar] = await Promise.all([
    db.select().from(reservas).where(eq(reservas.id, id)).limit(1),
    db.select().from(zonas).orderBy(asc(zonas.orden)),
    db.select().from(horarios).orderBy(asc(horarios.hora)),
    db.select().from(cierres).where(gte(cierres.fecha, today)).orderBy(asc(cierres.fecha)).limit(400),
    getBar(),
  ]);
  if (!r) notFound();
  if (r.estado === 'cancelada' || r.estado === 'rechazada') redirect(`/reserva/${id}`);
  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <h1 className="text-center font-display text-3xl font-semibold tracking-tight">Modificar reserva</h1>
      <p className="mt-1 text-center text-zinc-600">Cambia lo que necesites y guarda.</p>
      <BookingForm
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
