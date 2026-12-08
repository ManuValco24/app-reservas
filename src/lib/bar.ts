import { and, eq, inArray, sql } from 'drizzle-orm';
import { totalum } from 'totalum-sdk';

import { db } from '@/db';
import { bar, reservas } from '@/db/schema';

const BAR_VACIO = { id: 'main', nombre: 'Mi bar', logoUrl: '', enlaceCarta: '', confirmacionAutomatica: false, whatsappPhoneId: '', whatsappUserId: '', diasCerrados: '', accesoCodigo: 'reservas2026', antelacionHoras: 2, slug: null as string | null, ownerUserId: null as string | null, emailAviso: '' };

export async function getBar(id = 'main') {
  const [row] = await db.select().from(bar).where(eq(bar.id, id)).limit(1);
  return row ?? { ...BAR_VACIO, id };
}

export async function getBarBySlug(slug: string) {
  const [row] = await db.select().from(bar).where(eq(bar.slug, slug)).limit(1);
  return row ?? null;
}

/** Correo donde el establecimiento recibe los avisos de reservas. */
export function avisoEmail(b: { emailAviso: string }) {
  return b.emailAviso || process.env.TOTALUM_OWNER_EMAIL || '';
}

/** Today in Madrid as YYYY-MM-DD, and the current HH:MM there. */
export function nowMadrid() {
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
  return { today: p.slice(0, 10), time: p.slice(11, 16) };
}

/** Minutos de cortesía: pasado este tiempo desde la hora reservada, la reserva caduca. */
export const CORTESIA_MIN = 20;

/** Pasa a «caducada» las reservas pendientes o confirmadas cuyo margen de cortesía ya ha terminado. */
export async function expirarReservas() {
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' }).format(new Date(Date.now() - CORTESIA_MIN * 60_000));
  const limite = `${p.slice(0, 10)} ${p.slice(11, 16)}`;
  try {
    await db
      .update(reservas)
      .set({ estado: 'caducada' })
      .where(and(inArray(reservas.estado, ['pendiente', 'confirmada']), sql`${reservas.fecha} <= ${p.slice(0, 10)}`, sql`${reservas.fecha} || ' ' || ${reservas.hora} < ${limite}`));
  } catch (e) {
    console.error('expirarReservas', e);
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Avisa al cliente por correo del estado de su reserva. */
export async function emailCliente(
  b: { nombre: string; enlaceCarta: string },
  r: { email: string; nombreCliente: string; fecha: string; hora: string; comensales: number; zona: string },
  estado: 'pendiente' | 'confirmada' | 'rechazada' | 'cancelada' | 'caducada' | 'llegada',
) {
  if (!r.email) return;
  const [y, m, d] = r.fecha.split('-');
  const head = {
    pendiente: ['Hemos recibido tu reserva', 'El bar la revisará y te escribiremos por correo en cuanto la confirme.'],
    confirmada: ['Tu reserva está confirmada', '¡Te esperamos!'],
    cancelada: ['Tu reserva ha sido cancelada', 'Hemos cancelado tu reserva. Cuando quieras, puedes hacer otra.'],
    caducada: ['Tu reserva ha caducado', 'No te presentaste en los 20 minutos de cortesía y la mesa se ha liberado.'],
    llegada: ['Tu reserva está confirmada', '¡Te esperamos!'],
    rechazada: ['No hemos podido reservar tu mesa', 'Lo sentimos. Puedes probar con otra hora u otro día.'],
  }[estado];
  const carta = b.enlaceCarta && estado !== 'rechazada' && estado !== 'cancelada' ? `<p><a href="${esc(b.enlaceCarta)}">Ver la carta</a></p>` : '';
  try {
    await totalum.email.send({
      to: r.email,
      subject: `${head[0]} · ${b.nombre}`,
      html: `<h2>${head[0]}</h2><p>Hola ${esc(r.nombreCliente)}, ${head[1]}</p><p><b>${d}/${m}/${y}</b> a las <b>${r.hora}</b> · ${r.comensales} personas · ${esc(r.zona)}</p>${carta}<p>${esc(b.nombre)}</p>`,
      from: { name: b.nombre },
    });
    console.log('email cliente enviado', estado);
  } catch (e) {
    console.error('email cliente falló', e);
  }
}
