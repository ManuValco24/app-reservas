import { and, asc, desc, eq, gte, ne, notInArray, sql } from 'drizzle-orm';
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
import { expirarReservas, nowMadrid } from '@/lib/bar';

export const metadata = { title: 'Panel de reservas' };
const tone = { pendiente: 'amber', confirmada: 'green', rechazada: 'red', cancelada: 'red', caducada: 'red', llegada: 'green' } as const;
const label = { pendiente: 'Pendiente', confirmada: 'Confirmada', rechazada: 'Rechazada', cancelada: 'Cancelada', caducada: 'Caducada', llegada: 'Ha llegado' } as const;

export default async function Admin({ searchParams }: { searchParams: Promise<{ fecha?: string; n?: string; caducadas?: string }> }) {
  const sp = await searchParams;
  const hoy = nowMadrid().today;
  const dia1 = /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha ?? '');
  const todas = !dia1;
  const fecha = dia1 ? sp.fecha! : hoy;
  const limite = Math.min(Math.max(parseInt(sp.n ?? '', 10) || 100, 100), 1000);
  const cad = sp.caducadas === '1';
  await expirarReservas();
  const m = await miBar();
  if (!m) redirect('/login');
  if (!m.bar) return <SinBar />;
  const bar = m.bar;
  const [rows, [c], [cierre], zs] = await db.batch([
    db_list(bar.id, fecha, todas, limite + 1, cad),
    db_count(bar.id, fecha, todas, cad),
    db.select().from(cierresBar).where(and(eq(cierresBar.barId, bar.id), eq(cierresBar.fecha, fecha))).limit(1),
    db.select({ nombre: zonas.nombre }).from(zonas).where(eq(zonas.barId, bar.id)).orderBy(asc(zonas.orden)),
  ] as const);
  const dia = diaSemana(fecha);
  const cerrado = cierre ? (cierre.motivo || 'Día cerrado') : parseDias(bar.diasCerrados).includes(dia) ? `Cierre semanal (${DIAS[dia].toLowerCase()})` : '';
  const hayMas = rows.length > limite;
  const visibles = hayMas ? rows.slice(0, limite) : rows;
  const grupos: { fecha: string; items: typeof rows }[] = [];
  for (const r of visibles) {
    const g = grupos[grupos.length - 1];
    if (g && g.fecha === r.fecha) g.items.push(r);
    else grupos.push({ fecha: r.fecha, items: [r] });
  }
  const pendientes = rows.filter((r) => r.estado === 'pendiente').length;
  const mover = (n: number) => new Date(new Date(`${fecha}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
  const nav = 'rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium';
  return (
    <AppPage
      title={`${cad ? 'Reservas caducadas' : todas ? 'Próximas reservas' : 'Reservas del día'}`}
      description={todas ? 'Todas las reservas desde hoy, ordenadas por fecha. Se actualiza solo cada minuto.' : 'Se actualiza solo cada minuto.'}
      action={
        <form className="flex flex-wrap items-center gap-2">
          <Link className={nav} href={`/admin?fecha=${mover(-1)}`} aria-label="Día anterior">←</Link>
          <Link className={nav} href={`/admin?fecha=${hoy}`}>Hoy</Link>
          <Link className={nav} href={`/admin?fecha=${mover(1)}`} aria-label="Día siguiente">→</Link>
          <input type="date" name="fecha" defaultValue={fecha} className="rounded-lg border border-zinc-300 px-3 py-2" />
          <button className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium">Ver día</button>
          <Link className={nav} href={cad ? (todas ? '/admin' : `/admin?fecha=${fecha}`) : (todas ? '/admin?caducadas=1' : `/admin?fecha=${fecha}&caducadas=1`)}>{cad ? 'Ver activas' : 'Ver caducadas'}</Link>
          {cad && !todas && <input type="hidden" name="caducadas" value="1" />}
          {!todas && <Link className={nav} href="/admin">Ver todas</Link>}
        </form>
      }
    >
      <AdminTabs active="/admin" />
      <AutoRefresh />
      <NuevaReserva key={fecha} fecha={fecha} zonas={zs.map((z) => z.nombre)} />
      {!todas && cerrado && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">El bar está cerrado este día: {cerrado}.</p>}
      <div className="grid grid-cols-3 gap-4">
        <Stat label="Reservas" value={c?.n ?? 0} hint="Sin contar rechazadas ni canceladas" />
        <Stat label="Pendientes" value={pendientes} hint="Esperan tu respuesta" />
        <Stat label="Comensales" value={c?.personas ?? 0} />
      </div>
      {todas ? (
        rows.length === 0 ? (
          <Card><EmptyState title="Sin reservas próximas" text="Cuando alguien reserve, aparecerá aquí." /></Card>
        ) : (
          <>
            {grupos.map((g) => (
              <Card key={g.fecha} title={`${DIAS[diaSemana(g.fecha)]} ${fechaBonita(g.fecha)}${g.fecha === hoy ? ' · Hoy' : ''}`}>
                <Lista items={g.items} />
              </Card>
            ))}
            {hayMas && <Link className={`${nav} block text-center`} href={`/admin?n=${limite + 100}${cad ? '&caducadas=1' : ''}`}>Cargar más reservas</Link>}
          </>
        )
      ) : (
        <Card title={`${DIAS[dia]} ${fechaBonita(fecha)}`}>
          {rows.length === 0 ? (
            <EmptyState title="Sin reservas este día" text="Cuando alguien reserve, aparecerá aquí." />
          ) : (
            <Lista items={rows} />
          )}
        </Card>
      )}
    </AppPage>
  );
}

import { db } from '@/db';
function db_list(barId: string, fecha: string, todas: boolean, limite: number, cad: boolean) {
  const q = db.select().from(reservas);
  const est = cad ? eq(reservas.estado, 'caducada') : ne(reservas.estado, 'caducada');
  if (cad && todas) return q.where(and(eq(reservas.barId, barId), est)).orderBy(desc(reservas.fecha), desc(reservas.hora)).limit(limite);
  return todas
    ? q.where(and(eq(reservas.barId, barId), gte(reservas.fecha, fecha), est)).orderBy(asc(reservas.fecha), asc(reservas.hora)).limit(limite)
    : q.where(and(eq(reservas.barId, barId), eq(reservas.fecha, fecha), est)).orderBy(asc(reservas.hora));
}
function db_count(barId: string, fecha: string, todas: boolean, cad: boolean) {
  return db
    .select({ n: sql<number>`count(*)`, personas: sql<number>`coalesce(sum(${reservas.comensales}),0)` })
    .from(reservas)
    .where(and(eq(reservas.barId, barId), todas ? (cad ? undefined : gte(reservas.fecha, fecha)) : eq(reservas.fecha, fecha), notInArray(reservas.estado, ['rechazada', 'cancelada', 'caducada'])));
}

function Lista({ items }: { items: (typeof reservas.$inferSelect)[] }) {
  return (
  <ul className="divide-y divide-zinc-100">
    {items.map((r) => (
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
        {r.estado !== 'cancelada' && r.estado !== 'caducada' && <EstadoButtons id={r.id} estado={r.estado} />}
      </li>
    ))}
  </ul>
  );
}
