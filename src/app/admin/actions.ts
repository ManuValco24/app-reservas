'use server';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { totalum } from 'totalum-sdk';

import { db } from '@/db';
import { bar, reservas } from '@/db/schema';
import { currentSession } from '@/lib/auth';
import { isAdmin } from '@/lib/admin';
import { getBar, mensaje, sendWhatsApp } from '@/lib/bar';

async function guard() {
  const s = await currentSession();
  if (!s || !isAdmin(s.user)) throw new Error('No autorizado');
}

export async function setEstado(id: string, estado: 'confirmada' | 'rechazada') {
  await guard();
  const [r] = await db.select().from(reservas).where(eq(reservas.id, id)).limit(1);
  if (!r) return;
  await db.update(reservas).set({ estado }).where(eq(reservas.id, id));
  const b = await getBar();
  await sendWhatsApp(b.whatsappPhoneId, r.telefono, mensaje(b.nombre, r.nombreCliente, r.fecha, r.hora, estado === 'confirmada'));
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
    confirmacionAutomatica: fd.get('auto') === 'on',
    whatsappPhoneId: String(fd.get('whatsappPhoneId') ?? '').trim().slice(0, 40),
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
