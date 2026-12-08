import { and, asc, eq, notInArray, sql } from 'drizzle-orm';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AdminTabs } from '@/app/admin/tabs';
import { NuevaReserva } from '@/app/admin/nueva';
import { AutoRefresh, EstadoButtons } from '@/app/admin/controls';
import { AppPage, Badge, Card, EmptyState, Stat } from '@/components/ui';
import { SinBar } from '@/app/admin/sin-bar';
import { cierresBar, reservas, zonas } from '@/db/schema';
import { miBar } from '@/lib/mibar';
import { diaSemana, DIAS, fechaBonita, parseDias } from '@/lib/dias';
import { nowMadrid } from '@/lib/bar';

export const metadata = { title: 'Panel de reservas' };
const tone = { pendiente: 'amber', confirmada: 'green', rechazada: 'red', cancelada: 'red' } as const;
const label = { pendiente: 'Pendiente', confirmada: 'Confirmada', rechazada: 'Rechazada', cancelada: 'Cancelada' } as const;

export default async function Admin({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const sp = await searchParams;
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha ?? '') ? sp.fecha! : nowMadrid().today;
  const m = await miBar();
  if (!m) redirect('/login');
  if (!m.bar) return <SinBar />;
  const bar = m.bar;
  const [rows, [c], [cierre], zs] = await db.batch([
    db_list(bar.id, fecha),
    db_count(bar.id, fecha),
    db.select().from(cierresBar).where(and(eq(cierresBar.barId, bar.id), eq(cierresBar.fecha, fecha))).limit(1),
    db.select({ nombre: zonas.nombre }).from(zonas).where(eq(zonas.barId, bar.id)).orderBy(asc(zonas.orden)),
  ] as const);
  const dia = diaSemana(fecha);
  const cerrado = cierre ? (cierre.motivo || 'Día cerrado') : parseDias(bar.diasCerrados).includes(dia) ? `Cierre semanal (${DIAS[dia].toLowerCase()})` : '';
  const pendientes = rows.filter((r) => r.estado === 'pendiente').length;
  const mover = (n: number) => new Date(new Date(`${fecha}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
  const nav = 'rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium';
  return (
    <AppPage
      title="Reservas del día"
      description="Se actualiza solo cada minuto."
      action={
        <form className="flex flex-wrap items-center gap-2">
          <Link className={nav} href={`/admin?fecha=${mover(-1)}`} aria-label="Día anterior">←</Link>
          <Link className={nav} href="/admin">Hoy</Link>
          <Link className={nav} href={`/admin?fecha=${mover(1)}`} aria-label="Día siguiente">→</Link>
          <input type="date" name="fecha" defaultValue={fecha} className="rounded-lg border border-zinc-300 px-3 py-2" />
          <button className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium">Ver</button>
        </form>
      }
    >
      <AdminTabs active="/admin" />
      <AutoRefresh />
      <NuevaReserva key={fecha} fecha={fecha} zonas={zs.map((z) => z.nombre)} />
      {cerrado && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">El bar está cerrado este día: {cerrado}.</p>}
      <div className="grid grid-cols-3 gap-4">
        <Stat label="Reservas" value={c?.n ?? 0} hint="Sin contar rechazadas ni canceladas" />
        <Stat label="Pendientes" value={pendientes} hint="Esperan tu respuesta" />
        <Stat label="Comensales" value={c?.personas ?? 0} />
      </div>
      <Card title={`${DIAS[dia]} ${fechaBonita(fecha)}`}>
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
                  {r.email && <p className="text-sm text-zinc-600"><a className="underline" href={`mailto:${r.email}`}>{r.email}</a></p>}
                </div>
                {r.estado !== 'cancelada' && <EstadoButtons id={r.id} estado={r.estado} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </AppPage>
  );
}

import { db } from '@/db';
function db_list(barId: string, fecha: string) {
  return db.select().from(reservas).where(and(eq(reservas.barId, barId), eq(reservas.fecha, fecha))).orderBy(asc(reservas.hora));
}
function db_count(barId: string, fecha: string) {
  return db
    .select({ n: sql<number>`count(*)`, personas: sql<number>`coalesce(sum(${reservas.comensales}),0)` })
    .from(reservas)
    .where(and(eq(reservas.barId, barId), eq(reservas.fecha, fecha), notInArray(reservas.estado, ['rechazada', 'cancelada'])));
}
