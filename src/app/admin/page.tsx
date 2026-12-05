import { and, asc, eq, ne, sql } from 'drizzle-orm';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AutoRefresh, EstadoButtons } from '@/app/admin/controls';
import { AppPage, Badge, Card, EmptyState, Stat } from '@/components/ui';
import { reservas } from '@/db/schema';
import { isAdmin } from '@/lib/admin';
import { nowMadrid } from '@/lib/bar';
import { loadPage } from '@/lib/load-page';

export const metadata = { title: 'Panel de reservas' };
const tone = { pendiente: 'amber', confirmada: 'green', rechazada: 'red' } as const;
const label = { pendiente: 'Pendiente', confirmada: 'Confirmada', rechazada: 'Rechazada' } as const;

export default async function Admin({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const sp = await searchParams;
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha ?? '') ? sp.fecha! : nowMadrid().today;
  const { user, data } = await loadPage(() => [
    db_list(fecha),
    db_count(fecha),
  ] as const);
  if (!user) redirect('/login');
  if (!isAdmin(user)) redirect('/');
  const [rows, [c]] = data;
  return (
    <AppPage
      title="Reservas del día"
      description="Se actualiza solo cada minuto."
      action={
        <form className="flex gap-2">
          <input type="date" name="fecha" defaultValue={fecha} className="rounded-lg border border-zinc-300 px-3 py-2" />
          <button className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium">Ver</button>
        </form>
      }
    >
      <AutoRefresh />
      <div className="grid grid-cols-2 gap-4">
        <Stat label="Mesas reservadas" value={c?.n ?? 0} hint="Pendientes y confirmadas" />
        <Stat label="Comensales" value={c?.personas ?? 0} />
      </div>
      <Card title={fecha.split('-').reverse().join('/')}>
        {rows.length === 0 ? (
          <EmptyState title="Sin reservas este día" text="Cuando alguien reserve, aparecerá aquí." />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {r.hora} · {r.nombreCliente} <Badge tone={tone[r.estado]}>{label[r.estado]}</Badge>
                  </p>
                  <p className="text-sm text-zinc-600">
                    {r.comensales} personas · {r.zona} · <a className="underline" href={`tel:${r.telefono}`}>{r.telefono}</a>
                  </p>
                </div>
                <EstadoButtons id={r.id} estado={r.estado} />
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-sm"><Link className="underline" href="/admin/ajustes">Ajustes del bar</Link></p>
    </AppPage>
  );
}

import { db } from '@/db';
function db_list(fecha: string) {
  return db.select().from(reservas).where(eq(reservas.fecha, fecha)).orderBy(asc(reservas.hora));
}
function db_count(fecha: string) {
  return db
    .select({ n: sql<number>`count(*)`, personas: sql<number>`coalesce(sum(${reservas.comensales}),0)` })
    .from(reservas)
    .where(and(eq(reservas.fecha, fecha), ne(reservas.estado, 'rechazada')));
}
