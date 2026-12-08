import Link from 'next/link';
import { and, asc, eq, gte, inArray } from 'drizzle-orm';

import { BookingForm } from '@/app/booking-form';
import { db } from '@/db';
import { cierresBar, horarios, zonas } from '@/db/schema';
import { nowMadrid } from '@/lib/bar';
import { parseDias } from '@/lib/dias';

/** La página de reservas de un establecimiento: la usan «/» (el bar principal) y «/b/<enlace>». */
export async function BarBooking({ bar }: { bar: { id: string; nombre: string; logoUrl: string; diasCerrados: string; antelacionHoras: number } }) {
  const { today, time } = nowMadrid();
  const [z, c] = await Promise.all([
    db.select().from(zonas).where(eq(zonas.barId, bar.id)).orderBy(asc(zonas.orden)),
    db.select().from(cierresBar).where(and(eq(cierresBar.barId, bar.id), gte(cierresBar.fecha, today))).orderBy(asc(cierresBar.fecha)).limit(400),
  ]);
  const h = z.length ? await db.select().from(horarios).where(inArray(horarios.zonaId, z.map((x) => x.id))).orderBy(asc(horarios.hora)) : [];
  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <div className="text-center">
        {bar.logoUrl && <img src={bar.logoUrl} alt={bar.nombre} className="mx-auto mb-5 max-h-40 w-auto max-w-full object-contain sm:max-h-48" />}
        <h1 className="font-display text-3xl font-semibold tracking-tight">Reserva tu mesa</h1>
        <p className="mt-1 text-zinc-600">{bar.nombre}. Elige día, hora y zona. Te confirmaremos por correo.</p>
      </div>
      <BookingForm
        barId={bar.id}
        zonas={z.map((x) => ({ id: x.id, nombre: x.nombre, dias: parseDias(x.dias) }))}
        horarios={h}
        today={today}
        nowTime={time}
        antelacion={bar.antelacionHoras}
        cerrados={c.map((x) => x.fecha)}
        diasCerrados={parseDias(bar.diasCerrados)}
      />
      <p className="mt-6 text-center"><Link href="/mi-reserva" className="font-medium text-brand underline">¿Ya tienes una reserva? Modificar o cancelar</Link></p>
    </main>
  );
}
