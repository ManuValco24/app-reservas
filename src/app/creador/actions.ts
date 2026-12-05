'use server';
import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { bar } from '@/db/schema';

export async function cambiarAcceso(_prev: { ok: boolean; msg: string } | null, fd: FormData) {
  const key = process.env.CREATOR_KEY;
  const clave = String(fd.get('clave') ?? '');
  const nueva = String(fd.get('nueva') ?? '').trim().slice(0, 60);
  if (!key || clave !== key) return { ok: false, msg: 'Clave de creador incorrecta.' };
  if (nueva.length < 4) return { ok: false, msg: 'La contraseña debe tener al menos 4 caracteres.' };
  await db.update(bar).set({ accesoCodigo: nueva }).where(eq(bar.id, 'main'));
  console.log('contraseña de acceso cambiada por el creador');
  return { ok: true, msg: 'Contraseña de acceso cambiada.' };
}
