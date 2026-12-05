import { asc } from 'drizzle-orm';

import { BookingForm } from '@/app/booking-form';
import { db } from '@/db';
import { horarios, zonas } from '@/db/schema';
import { nowMadrid } from '@/lib/bar';

export const metadata = { title: 'Reservar mesa' };

export default async function Home() {
  const [z, h] = await Promise.all([
    db.select().from(zonas).orderBy(asc(zonas.orden)),
    db.select().from(horarios).orderBy(asc(horarios.hora)),
  ]);
  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Reserva tu mesa</h1>
      <p className="mt-1 text-zinc-600">Elige día, hora y zona. Te avisaremos por WhatsApp.</p>
      <BookingForm zonas={z} horarios={h} today={nowMadrid().today} nowTime={nowMadrid().time} />
    </main>
  );
}
