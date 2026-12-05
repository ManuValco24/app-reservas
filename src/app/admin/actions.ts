'use server';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { totalum } from 'totalum-sdk';

import { db } from '@/db';
import { bar, cierres, horarios, reservas, zonas } from '@/db/schema';
import { currentSession } from '@/lib/auth';
import { isAdmin } from '@/lib/admin';
import { emailCliente, getBar } from '@/lib/bar';

async function guard() {
  const s = await currentSession();
  if (!s || !isAdmin(s.user)) throw new Error('No autorizado');
}

export async function setEstado(id: string, estado: 'confirmada' | 'rechazada') {
  await guard();
  const [r] = await db.select().from(reservas).where(eq(reservas.id, id)).limit(1);
  if (!r) return;
  await db.update(reservas).set({ estado }).where(eq(reservas.id, id));
  await emailCliente(await getBar(), r, estado);
  console.log('reserva', id, estado);
  revalidatePath('/admin');
}

export async function guardarAjustes(fd: FormData) {
  await guard();
  const nombre = String(fd.get('nombre') ?? '').trim().slice(0, 80) || 'Mi bar';
  const enlaceCarta = String(fd.get('enlaceCarta') ?? '').trim().slice(0, 500);
  if (enlaceCarta && !/^https?:\/\//i.test(enlaceCarta)) return { ok: false, error: 'El enlace debe empezar por http:// o https://' };
  const set: Partial<typeof bar.$inferInsert> = {
    nombre,
    enlaceCarta,
    ...(String(fd.get('accesoCodigo') ?? '').trim() ? { accesoCodigo: String(fd.get('accesoCodigo')).trim().slice(0, 60) } : {}),
    confirmacionAutomatica: fd.get('auto') === 'on',
    diasCerrados: fd.getAll('cerrado').map(String).filter((d) => /^[0-6]$/.test(d)).join(','),
  };
  const file = fd.get('logo');
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith('image/') || file.size > 5_000_000) return { ok: false, error: 'El logo debe ser una imagen de menos de 5 MB.' };
    const up = await totalum.files.upload(file, { name: file.name, folder: 'logo', contentType: file.type });
    set.logoUrl = up.fileUrl ?? '';
  }
  await db.update(bar).set(set).where(eq(bar.id, 'main'));
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function setZonaDias(zonaId: string, dias: number[]) {
  await guard();
  const v = [...new Set(dias.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort().join(',');
  await db.update(zonas).set({ dias: v }).where(eq(zonas.id, zonaId));
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function addHora(zonaId: string, hora: string, mesas: number) {
  await guard();
  if (!HORA.test(hora)) return { ok: false, error: 'Hora no válida.' };
  const n = Math.floor(Number(mesas));
  if (!(n >= 1 && n <= 99)) return { ok: false, error: 'Las mesas deben ser entre 1 y 99.' };
  const [z] = await db.select().from(zonas).where(eq(zonas.id, zonaId)).limit(1);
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
  await guard();
  const n = Math.floor(Number(mesas));
  if (!(n >= 1 && n <= 99)) return;
  await db.update(horarios).set({ mesas: n }).where(eq(horarios.id, id));
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

export async function delHora(id: string) {
  await guard();
  await db.delete(horarios).where(eq(horarios.id, id));
  revalidatePath('/');
  revalidatePath('/admin/horarios');
}

export async function addCierre(desde: string, hasta: string, motivo: string) {
  await guard();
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
  await db.batch(fechas.map((fecha) => db.insert(cierres).values({ fecha, motivo: m }).onConflictDoUpdate({ target: cierres.fecha, set: { motivo: m } })) as never);
  revalidatePath('/');
  revalidatePath('/admin/cierres');
  return { ok: true };
}

export async function delCierre(fecha: string) {
  await guard();
  await db.delete(cierres).where(eq(cierres.fecha, fecha));
  revalidatePath('/');
  revalidatePath('/admin/cierres');
}
