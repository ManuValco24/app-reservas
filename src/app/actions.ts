'use server';
import { and, eq, ne, sql } from 'drizzle-orm';
import { totalum } from 'totalum-sdk';

import { db } from '@/db';
import { horarios, reservas, zonas } from '@/db/schema';
import { getBar, mensaje, nowMadrid, sendWhatsApp } from '@/lib/bar';

export async function getTaken(fecha: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return [];
  return db
    .select({ zona: reservas.zona, hora: reservas.hora, n: sql<number>`count(*)` })
    .from(reservas)
    .where(and(eq(reservas.fecha, fecha), ne(reservas.estado, 'rechazada')))
    .groupBy(reservas.zona, reservas.hora);
}

export async function reservar(input: {
  fecha: string; hora: string; comensales: number; zonaId: string; nombre: string; telefono: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const nombre = String(input.nombre ?? '').trim().slice(0, 80);
  const telefono = String(input.telefono ?? '').trim().slice(0, 25);
  const comensales = Math.floor(Number(input.comensales));
  if (!nombre || !telefono) return { ok: false, error: 'Escribe tu nombre y tu teléfono.' };
  if (telefono.replace(/\D/g, '').length < 9) return { ok: false, error: 'El teléfono no parece válido.' };
  if (!(comensales >= 1 && comensales <= 20)) return { ok: false, error: 'Elige entre 1 y 20 comensales.' };
  const { today, time } = nowMadrid();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.fecha) || input.fecha < today) return { ok: false, error: 'Elige una fecha válida.' };

  const [[zona], [slot], [taken], bar] = await Promise.all([
    db.select().from(zonas).where(eq(zonas.id, input.zonaId)).limit(1),
    db.select().from(horarios).where(and(eq(horarios.zonaId, input.zonaId), eq(horarios.hora, input.hora))).limit(1),
    db
      .select({ n: sql<number>`count(*)` })
      .from(reservas)
      .where(and(eq(reservas.fecha, input.fecha), eq(reservas.zona, input.zonaId), eq(reservas.hora, input.hora), ne(reservas.estado, 'rechazada'))),
    getBar(),
  ]);
  if (!zona || !slot) return { ok: false, error: 'Esa hora no está disponible.' };
  if (input.fecha === today && input.hora <= time) return { ok: false, error: 'Esa hora ya ha pasado.' };
  if ((taken?.n ?? 0) >= slot.mesas) return { ok: false, error: 'Esa hora se ha completado. Elige otra.' };

  const id = crypto.randomUUID();
  const estado = bar.confirmacionAutomatica ? 'confirmada' : 'pendiente';
  await db.insert(reservas).values({
    id, fecha: input.fecha, hora: input.hora, comensales, zona: zona.nombre, nombreCliente: nombre, telefono, estado,
    createdAt: new Date().toISOString(),
  });
  console.log('reserva creada', id, estado);

  const owner = process.env.TOTALUM_OWNER_EMAIL;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  if (owner) {
    try {
      await totalum.email.send({
        to: owner,
        subject: `Nueva reserva: ${input.fecha} ${input.hora}`,
        html: `<p><b>${esc(nombre)}</b> (${esc(telefono)})</p><p>${input.fecha} a las ${input.hora} · ${comensales} personas · ${esc(zona.nombre)} · ${estado}</p>`,
        from: { name: bar.nombre },
      });
    } catch (e) {
      console.error('email al dueño falló', e);
    }
  }
  if (estado === 'confirmada') {
    await sendWhatsApp(bar.whatsappPhoneId, telefono, mensaje(bar.nombre, nombre, input.fecha, input.hora, true));
  }
  return { ok: true, id };
}
