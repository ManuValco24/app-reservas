import Link from 'next/link';
import { asc, gte } from 'drizzle-orm';

import { BookingForm } from '@/app/booking-form';
import { db } from '@/db';
import { cierres, horarios, zonas } from '@/db/schema';
import { getBar, nowMadrid } from '@/lib/bar';
import { parseDias } from '@/lib/dias';

export const metadata = { title: 'Reservar mesa' };

export default async function Home() {
  const { today, time } = nowMadrid();
  const [z, h, c, bar] = await Promise.all([
    db.select().from(zonas).orderBy(asc(zonas.orden)),
    db.select().from(horarios).orderBy(asc(horarios.hora)),
    db.select().from(cierres).where(gte(cierres.fecha, today)).orderBy(asc(cierres.fecha)).limit(400),
    getBar(),
  ]);
  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <div className="text-center">
        {bar.logoUrl && <img src={bar.logoUrl} alt={bar.nombre} className="mx-auto mb-5 max-h-40 w-auto max-w-full object-contain sm:max-h-48" />}
        <h1 className="font-display text-3xl font-semibold tracking-tight">Reserva tu mesa</h1>
        <p className="mt-1 text-zinc-600">Elige día, hora y zona. Te confirmaremos por correo.</p>
      </div>
      <BookingForm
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
