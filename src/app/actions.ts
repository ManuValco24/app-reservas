'use server';
import { and, eq, inArray, ne, notInArray, sql } from 'drizzle-orm';
import { totalum } from 'totalum-sdk';

import { db } from '@/db';
import { cierresBar, horarios, reservas, zonas } from '@/db/schema';
import { avisoEmail, getBar, emailCliente, expirarReservas, nowMadrid } from '@/lib/bar';
import { diaSemana, parseDias } from '@/lib/dias';

export async function getTaken(fecha: string, barId: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return [];
  await expirarReservas();
  return db
    .select({ zona: reservas.zona, hora: reservas.hora, n: sql<number>`count(*)` })
    .from(reservas)
    .where(and(eq(reservas.barId, String(barId)), eq(reservas.fecha, fecha), notInArray(reservas.estado, ['rechazada', 'cancelada', 'caducada'])))
    .groupBy(reservas.zona, reservas.hora);
}

type Input = { fecha: string; hora: string; comensales: number; zonaId: string; nombre: string; telefono: string; email: string };
type Res = { ok: true; id: string } | { ok: false; error: string };

export async function reservar(input: Input): Promise<Res> {
  return guardar(input);
}

export async function modificarReserva(id: string, input: Input): Promise<Res> {
  const [r] = await db.select({ estado: reservas.estado, fecha: reservas.fecha }).from(reservas).where(eq(reservas.id, String(id))).limit(1);
  if (!r) return { ok: false, error: 'No encontramos esa reserva.' };
  if (r.estado === 'cancelada' || r.estado === 'rechazada' || r.estado === 'caducada') return { ok: false, error: 'Esa reserva ya no se puede modificar.' };
  return guardar(input, id);
}

export async function cancelarReserva(id: string): Promise<{ ok: boolean }> {
  const [r] = await db.select().from(reservas).where(eq(reservas.id, String(id))).limit(1);
  if (!r || r.estado === 'cancelada') return { ok: !!r };
  await db.update(reservas).set({ estado: 'cancelada' }).where(eq(reservas.id, r.id));
  console.log('reserva cancelada', r.id);
  const bar = await getBar(r.barId);
  const owner = avisoEmail(bar);
  if (owner) {
    try {
      await totalum.email.send({ to: owner, subject: `Reserva cancelada: ${r.fecha} ${r.hora}`, html: `<p>${r.nombreCliente.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)} ha cancelado su reserva del ${r.fecha} a las ${r.hora} (${r.comensales} personas, ${r.zona}).</p>`, from: { name: bar.nombre } });
    } catch (e) {
      console.error('email al dueño falló', e);
    }
  }
  await emailCliente(bar, r, 'cancelada');
  return { ok: true };
}

export async function buscarReservas(contacto: string) {
  await expirarReservas();
  const q = String(contacto ?? '').trim().toLowerCase().slice(0, 120);
  const digits = q.replace(/\D/g, '');
  const { today } = nowMadrid();
  let cond;
  if (q.includes('@')) cond = eq(reservas.email, q);
  else if (digits.length >= 9) cond = eq(reservas.telefono, q.replace(/[\s.-]/g, ''));
  else return [];
  const rows = await db
    .select()
    .from(reservas)
    .where(and(cond, inArray(reservas.estado, ['pendiente', 'confirmada']), sql`${reservas.fecha} >= ${today}`))
    .orderBy(reservas.fecha, reservas.hora)
    .limit(20);
  return rows.map((r) => ({ id: r.id, fecha: r.fecha, hora: r.hora, comensales: r.comensales, zona: r.zona, estado: r.estado }));
}

async function guardar(input: Input, editId?: string): Promise<Res> {
  await expirarReservas();
  const nombre = String(input.nombre ?? '').trim().slice(0, 80);
  const telefono = String(input.telefono ?? '').replace(/[\s.-]/g, '').slice(0, 25);
  const email = String(input.email ?? '').trim().toLowerCase().slice(0, 120);
  const comensales = Math.floor(Number(input.comensales));
  if (!nombre || !telefono) return { ok: false, error: 'Escribe tu nombre y tu teléfono.' };
  if (telefono.replace(/\D/g, '').length < 9) return { ok: false, error: 'El teléfono no parece válido.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Escribe un correo válido.' };
  if (!(comensales >= 1 && comensales <= 20)) return { ok: false, error: 'Elige entre 1 y 20 comensales.' };
  const { today, time } = nowMadrid();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.fecha) || input.fecha < today) return { ok: false, error: 'Elige una fecha válida.' };

  const [zona] = await db.select().from(zonas).where(eq(zonas.id, input.zonaId)).limit(1);
  if (!zona) return { ok: false, error: 'Esa hora no está disponible.' };
  const [[slot], [cierre], bar] = await Promise.all([
    db.select().from(horarios).where(and(eq(horarios.zonaId, input.zonaId), eq(horarios.hora, input.hora))).limit(1),
    db.select().from(cierresBar).where(and(eq(cierresBar.barId, zona.barId), eq(cierresBar.fecha, input.fecha))).limit(1),
    getBar(zona.barId),
  ]);
  if (!slot) return { ok: false, error: 'Esa hora no está disponible.' };
  const dia = diaSemana(input.fecha);
  if (cierre || parseDias(bar.diasCerrados).includes(dia)) return { ok: false, error: 'El bar está cerrado ese día.' };
  if (!parseDias(zona.dias).includes(dia)) return { ok: false, error: 'Esa zona no está disponible ese día.' };
  if (input.fecha === today && input.hora <= time) return { ok: false, error: 'Esa hora ya ha pasado.' };
  const lim = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + bar.antelacionHoras * 60;
  if (bar.antelacionHoras > 0 && input.fecha === today && Number(input.hora.slice(0, 2)) * 60 + Number(input.hora.slice(3, 5)) < lim) return { ok: false, error: `Solo se puede reservar hasta ${bar.antelacionHoras} h antes de la hora de la reserva. Elige una hora más tarde o llama al bar.` };
  const [taken] = await db
    .select({ n: sql<number>`count(*)` })
    .from(reservas)
    .where(and(eq(reservas.barId, zona.barId), eq(reservas.fecha, input.fecha), eq(reservas.zona, zona.nombre), eq(reservas.hora, input.hora), editId ? ne(reservas.id, editId) : undefined, notInArray(reservas.estado, ['rechazada', 'cancelada', 'caducada'])));
  if (slot.maxComensales > 0 && comensales > slot.maxComensales) return { ok: false, error: `A esa hora el máximo es de ${slot.maxComensales} comensales.` };
  if ((taken?.n ?? 0) >= slot.mesas) return { ok: false, error: 'Esa hora se ha completado. Elige otra.' };

  const id = editId ?? crypto.randomUUID();
  const estado = bar.confirmacionAutomatica ? 'confirmada' : 'pendiente';
  if (editId) {
    await db.update(reservas).set({ fecha: input.fecha, hora: input.hora, comensales, zona: zona.nombre, barId: zona.barId, nombreCliente: nombre, telefono, email, estado }).where(eq(reservas.id, editId));
    console.log('reserva modificada', id, estado);
  } else {
    await db.insert(reservas).values({
      id, barId: zona.barId, fecha: input.fecha, hora: input.hora, comensales, zona: zona.nombre, nombreCliente: nombre, telefono, email, estado,
      createdAt: new Date().toISOString(),
    });
    console.log('reserva creada', id, estado);
  }

  const owner = avisoEmail(bar);
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  if (owner) {
    try {
      await totalum.email.send({
        to: owner,
        subject: `${editId ? 'Reserva modificada' : 'Nueva reserva'}: ${input.fecha} ${input.hora}`,
        html: `<p><b>${esc(nombre)}</b> (${esc(telefono)}, ${esc(email)})</p><p>${input.fecha} a las ${input.hora} · ${comensales} personas · ${esc(zona.nombre)} · ${estado}</p>`,
        from: { name: bar.nombre },
      });
    } catch (e) {
      console.error('email al dueño falló', e);
    }
  }
  await emailCliente(bar, { email, nombreCliente: nombre, fecha: input.fecha, hora: input.hora, comensales, zona: zona.nombre }, estado);
  return { ok: true, id };
}
