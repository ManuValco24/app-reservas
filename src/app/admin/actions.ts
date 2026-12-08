'use server';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { totalum } from 'totalum-sdk';

import { db } from '@/db';
import { bar, cierresBar, horarios, reservas, zonas } from '@/db/schema';
import { emailCliente } from '@/lib/bar';
import { miBar, slugValido } from '@/lib/mibar';

/** Comprueba la sesión y devuelve el establecimiento de esa cuenta: todo lo que se toca es de él. */
async function guard() {
  const m = await miBar();
  if (!m?.bar) throw new Error('No autorizado');
  return m.bar;
}

const zonasDe = (barId: string) => db.select({ id: zonas.id }).from(zonas).where(eq(zonas.barId, barId));

export async function setEstado(id: string, estado: 'confirmada' | 'rechazada' | 'llegada') {
  const b = await guard();
  const [r] = await db.select().from(reservas).where(and(eq(reservas.id, id), eq(reservas.barId, b.id))).limit(1);
  if (!r) return;
  await db.update(reservas).set({ estado }).where(eq(reservas.id, id));
  if (estado !== 'llegada') await emailCliente(b, r, estado);
  console.log('reserva', id, estado);
  revalidatePath('/admin');
}

export async function eliminarReserva(id: string) {
  const b = await guard();
  await db.delete(reservas).where(and(eq(reservas.id, id), eq(reservas.barId, b.id)));
  console.log('reserva eliminada', id);
  revalidatePath('/admin');
}

export async function guardarAjustes(fd: FormData) {
  const b = await guard();
  const slug = String(fd.get('slug') ?? '').trim().toLowerCase();
  if (!slugValido(slug)) return { ok: false, error: 'El enlace debe tener entre 3 y 40 letras minúsculas, números o guiones.' };
  const [dup] = await db.select({ id: bar.id }).from(bar).where(eq(bar.slug, slug)).limit(1);
  if (dup && dup.id !== b.id) return { ok: false, error: 'Ese enlace ya lo usa otro establecimiento. Elige otro.' };
  const emailAviso = String(fd.get('emailAviso') ?? '').trim().toLowerCase().slice(0, 120);
  if (emailAviso && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAviso)) return { ok: false, error: 'El correo de avisos no es válido.' };
  const nombre = String(fd.get('nombre') ?? '').trim().slice(0, 80) || 'Mi bar';
  const enlaceCarta = String(fd.get('enlaceCarta') ?? '').trim().slice(0, 500);
  if (enlaceCarta && !/^https?:\/\//i.test(enlaceCarta)) return { ok: false, error: 'El enlace debe empezar por http:// o https://' };
  const set: Partial<typeof bar.$inferInsert> = {
    nombre,
    slug,
    emailAviso,
    enlaceCarta,
    confirmacionAutomatica: fd.get('auto') === 'on',
    antelacionHoras: Math.min(72, Math.max(0, Math.floor(Number(fd.get('antelacion') ?? 2)) || 0)),
    diasCerrados: fd.getAll('cerrado').map(String).filter((d) => /^[0-6]$/.test(d)).join(','),
  };
  const file = fd.get('logo');
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith('image/') || file.size > 5_000_000) return { ok: false, error: 'El logo debe ser una imagen de menos de 5 MB.' };
    const up = await totalum.files.upload(file, { name: file.name, folder: 'logo', contentType: file.type });
    set.logoUrl = up.fileUrl ?? '';
  }
  await db.update(bar).set(set).where(eq(bar.id, b.id));
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function setZonaDias(zonaId: string, dias: number[]) {
  const b = await guard();
  const v = [...new Set(dias.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort().join(',');
  await db.update(zonas).set({ dias: v }).where(and(eq(zonas.id, zonaId), eq(zonas.barId, b.id)));
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function addHora(zonaId: string, hora: string, mesas: number) {
  const b = await guard();
  if (!HORA.test(hora)) return { ok: false, error: 'Hora no válida.' };
  const n = Math.floor(Number(mesas));
  if (!(n >= 1 && n <= 99)) return { ok: false, error: 'Las mesas deben ser entre 1 y 99.' };
  const [z] = await db.select().from(zonas).where(and(eq(zonas.id, zonaId), eq(zonas.barId, b.id))).limit(1);
  if (!z) return { ok: false, error: 'Zona no encontrada.' };
  await db.insert(horarios).values({ id: `${zonaId}-${hora.replace(':', '')}`, zonaId, hora, mesas: n }).onConflictDoUpdate({
    target: horarios.id,
    set: { mesas: n },
  });
  revalidatePath('/');
  revalidatePath('/admin/horarios');
  return { ok: true };
}

export async function setMesas(id: string, mesas: number) {
  const b = await guard();
  const n = Math.floor(Number(mesas));
  if (!(n >= 1 && n <= 99)) return;
  await db.update(horarios).set({ mesas: n }).where(and(eq(horarios.id, id), inArray(horarios.zonaId, zonasDe(b.id))));
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

export async function delHora(id: string) {
  const b = await guard();
  await db.delete(horarios).where(and(eq(horarios.id, id), inArray(horarios.zonaId, zonasDe(b.id))));
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

export async function addCierre(desde: string, hasta: string, motivo: string) {
  const b = await guard();
  const f = /^\d{4}-\d{2}-\d{2}$/;
  if (!f.test(desde)) return { ok: false, error: 'Elige una fecha.' };
  const fin = f.test(hasta) && hasta > desde ? hasta : desde;
  const fechas: string[] = [];
  for (let d = new Date(`${desde}T00:00:00Z`); fechas.length < 90; d = new Date(d.getTime() + 86_400_000)) {
    const s = d.toISOString().slice(0, 10);
    if (s > fin) break;
    fechas.push(s);
  }
  const m = String(motivo ?? '').trim().slice(0, 100);
  await db.batch(fechas.map((fecha) => db.insert(cierresBar).values({ id: `${b.id}:${fecha}`, barId: b.id, fecha, motivo: m }).onConflictDoUpdate({ target: cierresBar.id, set: { motivo: m } })) as never);
  revalidatePath('/');
  revalidatePath('/admin/cierres');
  return { ok: true };
}

export async function delCierre(fecha: string) {
  const b = await guard();
  await db.delete(cierresBar).where(and(eq(cierresBar.barId, b.id), eq(cierresBar.fecha, fecha)));
  revalidatePath('/');
  revalidatePath('/admin/cierres');
}

export async function setMaxComensales(id: string, max: number) {
  const b = await guard();
  const n = Math.floor(Number(max));
  if (!(n >= 0 && n <= 20)) return;
  await db.update(horarios).set({ maxComensales: n }).where(and(eq(horarios.id, id), inArray(horarios.zonaId, zonasDe(b.id))));
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

export async function addZona(nombre: string, copiarDe: string) {
  const b = await guard();
  const n = String(nombre ?? '').trim().slice(0, 40);
  if (!n) return { ok: false, error: 'Escribe el nombre de la zona.' };
  const todas = await db.select().from(zonas).where(eq(zonas.barId, b.id));
  if (todas.some((z) => z.nombre.toLowerCase() === n.toLowerCase())) return { ok: false, error: 'Ya hay una zona con ese nombre.' };
  const id = `z-${crypto.randomUUID().slice(0, 8)}`;
  const orden = todas.reduce((m, z) => Math.max(m, z.orden), 0) + 1;
  const origen = todas.find((z) => z.id === copiarDe);
  const horas = origen ? await db.select().from(horarios).where(eq(horarios.zonaId, origen.id)) : [];
  await db.batch([
    db.insert(zonas).values({ id, nombre: n, orden, barId: b.id, dias: origen?.dias ?? '0,1,2,3,4,5,6' }),
    ...horas.map((h) => db.insert(horarios).values({ id: `${id}-${h.hora.replace(':', '')}`, zonaId: id, hora: h.hora, mesas: h.mesas, maxComensales: h.maxComensales })),
  ] as never);
  console.log('zona añadida', id);
  revalidatePath('/');
  revalidatePath('/admin/horarios');
  return { ok: true };
}

export async function renombrarZona(id: string, nombre: string) {
  const b = await guard();
  const n = String(nombre ?? '').trim().slice(0, 40);
  if (!n) return { ok: false, error: 'Escribe el nombre de la zona.' };
  const todas = await db.select().from(zonas).where(eq(zonas.barId, b.id));
  const z = todas.find((x) => x.id === id);
  if (!z) return { ok: false, error: 'Zona no encontrada.' };
  if (todas.some((x) => x.id !== id && x.nombre.toLowerCase() === n.toLowerCase())) return { ok: false, error: 'Ya hay una zona con ese nombre.' };
  await db.batch([
    db.update(zonas).set({ nombre: n }).where(eq(zonas.id, id)),
    db.update(reservas).set({ zona: n }).where(and(eq(reservas.barId, b.id), eq(reservas.zona, z.nombre))),
  ] as never);
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function delZona(id: string) {
  const b = await guard();
  const [z] = await db.select({ id: zonas.id }).from(zonas).where(and(eq(zonas.id, id), eq(zonas.barId, b.id))).limit(1);
  if (!z) return;
  await db.batch([db.delete(horarios).where(eq(horarios.zonaId, id)), db.delete(zonas).where(eq(zonas.id, id))] as never);
  console.log('zona quitada', id);
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

/** Reserva hecha por el administrador: sin límites de fecha, hora ni aforo. */
export async function reservaAdmin(input: { fecha: string; hora: string; comensales: number; zona: string; nombre: string; telefono: string; email: string }) {
  const b = await guard();
  const nombre = String(input.nombre ?? '').trim().slice(0, 80);
  const telefono = String(input.telefono ?? '').replace(/[\s.-]/g, '').slice(0, 25);
  const email = String(input.email ?? '').trim().toLowerCase().slice(0, 120);
  const comensales = Math.floor(Number(input.comensales));
  const zona = String(input.zona ?? '').trim().slice(0, 40);
  if (!nombre) return { ok: false, error: 'Escribe el nombre del cliente.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.fecha)) return { ok: false, error: 'Elige una fecha.' };
  if (!HORA.test(input.hora)) return { ok: false, error: 'Elige una hora.' };
  if (!(comensales >= 1 && comensales <= 99)) return { ok: false, error: 'Los comensales deben ser entre 1 y 99.' };
  if (!zona) return { ok: false, error: 'Elige una zona.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'El correo no es válido.' };
  const id = crypto.randomUUID();
  await db.insert(reservas).values({ id, barId: b.id, fecha: input.fecha, hora: input.hora, comensales, zona, nombreCliente: nombre, telefono, email, estado: 'confirmada', createdAt: new Date().toISOString() });
  console.log('reserva creada por el administrador', id);
  if (email) await emailCliente(b, { email, nombreCliente: nombre, fecha: input.fecha, hora: input.hora, comensales, zona }, 'confirmada');
  revalidatePath('/admin');
  return { ok: true };
}

export type Informe = {
  desde: string; hasta: string; total: number; comensales: number;
  porEstado: { estado: string; n: number; personas: number }[];
  porZona: { zona: string; n: number; personas: number }[];
  porHora: { hora: string; n: number; personas: number }[];
  porDia: { fecha: string; n: number; personas: number }[];
  lista: { fecha: string; hora: string; zona: string; nombre: string; telefono: string; comensales: number; estado: string }[];
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function datosInforme(desde: string, hasta: string): Promise<Informe | null> {
  const b = await guard();
  const f = /^\d{4}-\d{2}-\d{2}$/;
  if (!f.test(desde) || !f.test(hasta) || hasta < desde) return null;
  const rows = await db.select().from(reservas).where(and(eq(reservas.barId, b.id), sql`${reservas.fecha} >= ${desde}`, sql`${reservas.fecha} <= ${hasta}`)).orderBy(reservas.fecha, reservas.hora).limit(5000);
  const vivas = rows.filter((r) => r.estado === 'pendiente' || r.estado === 'confirmada' || r.estado === 'llegada');
  const agrupa = <K extends string>(list: typeof rows, key: (r: (typeof rows)[number]) => string, name: K) => {
    const m = new Map<string, { n: number; personas: number }>();
    for (const r of list) { const a = m.get(key(r)) ?? { n: 0, personas: 0 }; a.n++; a.personas += r.comensales; m.set(key(r), a); }
    return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ [name]: k, ...v }));
  };
  return {
    desde, hasta, total: vivas.length, comensales: vivas.reduce((s, r) => s + r.comensales, 0),
    porEstado: agrupa(rows, (r) => r.estado, 'estado') as Informe['porEstado'],
    porZona: agrupa(vivas, (r) => r.zona, 'zona') as Informe['porZona'],
    porHora: agrupa(vivas, (r) => r.hora, 'hora') as Informe['porHora'],
    porDia: agrupa(vivas, (r) => r.fecha, 'fecha') as Informe['porDia'],
    lista: rows.map((r) => ({ fecha: r.fecha, hora: r.hora, zona: r.zona, nombre: r.nombreCliente, telefono: r.telefono, comensales: r.comensales, estado: r.estado })),
  };
}

export async function pdfInforme(desde: string, hasta: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const d = await datosInforme(desde, hasta);
  if (!d) return { ok: false, error: 'Elige unas fechas válidas.' };
  const b = await guard();
  const fb = (x: string) => x.split('-').reverse().join('/');
  const tabla = (titulo: string, cab: string, filas: [string, number, number][]) =>
    `<h2>${titulo}</h2><table><tr><th>${cab}</th><th>Reservas</th><th>Comensales</th></tr>${filas.map((r) => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') || '<tr><td colspan="3">Sin datos</td></tr>'}</table>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:Helvetica,Arial,sans-serif;color:#111;font-size:12px}h1{margin:0}h2{margin:22px 0 6px;font-size:15px}
table{width:100%;border-collapse:collapse}td,th{padding:5px 6px;border-bottom:1px solid #ddd;text-align:left}th{background:#f3f4f6}
.k{display:flex;gap:12px;margin-top:14px}.k div{flex:1;border:1px solid #ddd;border-radius:8px;padding:10px}.k b{font-size:22px;display:block}
</style></head><body>
<h1>${esc(b.nombre)} · Historial de reservas</h1><p>Del ${fb(desde)} al ${fb(hasta)}</p>
<div class="k"><div><b>${d.total}</b>Reservas (sin canceladas ni rechazadas)</div><div><b>${d.comensales}</b>Comensales</div></div>
${tabla('Por estado', 'Estado', d.porEstado.map((r) => [r.estado, r.n, r.personas]))}
${tabla('Por zona', 'Zona', d.porZona.map((r) => [r.zona, r.n, r.personas]))}
${tabla('Por hora', 'Hora', d.porHora.map((r) => [r.hora, r.n, r.personas]))}
${tabla('Por día', 'Día', d.porDia.map((r) => [fb(r.fecha), r.n, r.personas]))}
<h2>Detalle de reservas</h2><table><tr><th>Fecha</th><th>Hora</th><th>Zona</th><th>Cliente</th><th>Teléfono</th><th>Pers.</th><th>Estado</th></tr>
${d.lista.map((r) => `<tr><td>${fb(r.fecha)}</td><td>${r.hora}</td><td>${esc(r.zona)}</td><td>${esc(r.nombre)}</td><td>${esc(r.telefono)}</td><td>${r.comensales}</td><td>${r.estado}</td></tr>`).join('') || '<tr><td colspan="7">Sin reservas</td></tr>'}</table>
</body></html>`;
  try {
    const pdf = await totalum.pdf.fromHtml({ name: `reservas-${desde}-${hasta}`, html, options: { format: 'A4', printBackground: true, margin: { top: '15mm', bottom: '15mm', left: '12mm', right: '12mm' } } });
    console.log('informe pdf generado', desde, hasta);
    return { ok: true, url: pdf.url };
  } catch (e) {
    console.error('informe pdf falló', e);
    return { ok: false, error: 'No se pudo crear el PDF. Inténtalo de nuevo.' };
  }
}
