'use server';
import { and, eq, isNull } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

import { db } from '@/db';
import { bar, horarios, zonas } from '@/db/schema';
import { isAdmin } from '@/lib/admin';
import { currentSession } from '@/lib/auth';
import { slugDe } from '@/lib/mibar';

/** Crea el establecimiento de la cuenta (o, para el dueño de la app, reclama el bar que ya existía). */
export async function crearBar(fd: FormData) {
  const s = await currentSession();
  if (!s) return { ok: false, error: 'Inicia sesión.' };
  const [ya] = await db.select({ id: bar.id }).from(bar).where(eq(bar.ownerUserId, s.user.id)).limit(1);
  if (ya) return { ok: true };
  if (isAdmin(s.user)) {
    const r = await db.update(bar).set({ ownerUserId: s.user.id, emailAviso: s.user.email }).where(and(eq(bar.id, 'main'), isNull(bar.ownerUserId))).returning({ id: bar.id });
    if (r.length) { console.log('bar principal reclamado', s.user.id); revalidatePath('/admin'); return { ok: true }; }
  }
  const nombre = String(fd.get('nombre') ?? '').trim().slice(0, 80);
  if (nombre.length < 2) return { ok: false, error: 'Escribe el nombre del establecimiento.' };
  const base = slugDe(nombre) || 'bar';
  let slug = base.length >= 3 ? base : `${base}-bar`;
  const id = crypto.randomUUID();
  for (let i = 0; i < 5; i++) {
    const [dup] = await db.select({ id: bar.id }).from(bar).where(eq(bar.slug, slug)).limit(1);
    if (!dup) break;
    slug = `${base}-${crypto.randomUUID().slice(0, 4)}`;
  }
  const zs = [['Interior', ['13:30', '14:00', '14:30', '20:30', '21:00', '21:30', '22:00']], ['Terraza', ['13:30', '14:00', '20:00', '20:30', '21:00']], ['Salón', ['14:00', '21:00']]] as const;
  const zid = (i: number) => `z-${id.slice(0, 8)}-${i}`;
  await db.batch([
    db.insert(bar).values({ id, nombre, slug, ownerUserId: s.user.id, emailAviso: s.user.email, accesoCodigo: '' }),
    ...zs.map(([n], i) => db.insert(zonas).values({ id: zid(i), nombre: n, orden: i + 1, barId: id })),
    ...zs.flatMap(([, hs], i) => hs.map((h) => db.insert(horarios).values({ id: `${zid(i)}-${h.replace(':', '')}`, zonaId: zid(i), hora: h, mesas: 5 }))),
  ] as never);
  console.log('establecimiento creado', id, slug);
  revalidatePath('/admin');
  return { ok: true };
}
