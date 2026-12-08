import { expirarReservas } from '@/lib/bar';
import { eq } from 'drizzle-orm';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Badge, Card } from '@/components/ui';
import { db } from '@/db';
import { reservas } from '@/db/schema';
import { getBar } from '@/lib/bar';
import { CancelButton } from './cancel-button';

export const metadata = { title: 'Tu reserva' };
const label = { pendiente: 'Pendiente', confirmada: 'Confirmada', rechazada: 'Rechazada', cancelada: 'Cancelada', caducada: 'Caducada', llegada: 'Cliente llegado' } as const;
const text = {
  pendiente: 'Hemos recibido tu reserva. El bar la confirmará en breve y te avisará por correo.',
  caducada: 'No te presentaste en los 20 minutos de cortesía y la reserva ha caducado. Puedes hacer otra.',
  llegada: '¡Bienvenido! Tu mesa está lista.',
  confirmada: '¡Tu mesa está confirmada! Te esperamos.',
  rechazada: 'Lo sentimos, no hemos podido reservar tu mesa. Prueba con otra hora.',
  cancelada: 'Esta reserva está cancelada.',
} as const;

export default async function Reserva({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await expirarReservas();
  const [r] = await db.select().from(reservas).where(eq(reservas.id, id)).limit(1);
  if (!r) notFound();
  const bar = await getBar(r.barId);
  const [y, m, d] = r.fecha.split('-');
  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <Card title="Tu reserva" action={<Badge tone={r.estado === 'confirmada' ? 'green' : r.estado === 'rechazada' || r.estado === 'cancelada' || r.estado === 'caducada' ? 'red' : 'amber'}>{label[r.estado]}</Badge>}>
        <p className="text-zinc-700">{text[r.estado]}</p>
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <dt className="text-zinc-500">Fecha</dt><dd className="font-medium">{d}/{m}/{y}</dd>
          <dt className="text-zinc-500">Hora</dt><dd className="font-medium">{r.hora}</dd>
          <dt className="text-zinc-500">Comensales</dt><dd className="font-medium">{r.comensales}</dd>
          <dt className="text-zinc-500">Zona</dt><dd className="font-medium">{r.zona}</dd>
          <dt className="text-zinc-500">Nombre</dt><dd className="font-medium">{r.nombreCliente}</dd>
        </dl>
        {(r.estado === 'pendiente' || r.estado === 'confirmada') && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link href={`/reserva/${r.id}/modificar`} className="rounded-xl border border-zinc-300 px-5 py-3 text-center font-medium hover:bg-zinc-50">Modificar reserva</Link>
            <CancelButton id={r.id} />
          </div>
        )}
        {bar.enlaceCarta && r.estado !== 'cancelada' && r.estado !== 'caducada' && (
          <a href={bar.enlaceCarta} target="_blank" rel="noopener noreferrer" className="mt-6 block rounded-xl bg-brand px-5 py-4 text-center text-lg font-semibold text-white hover:opacity-90">
            Ver la carta
          </a>
        )}
      </Card>
    </main>
  );
}
