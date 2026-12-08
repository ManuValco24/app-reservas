import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { bar } from '@/db/schema';
import { currentSession } from '@/lib/auth';

/** El establecimiento que administra la persona con sesión (cada cuenta tiene el suyo). */
export async function miBar() {
  const s = await currentSession({ admin: false });
  if (!s) return null;
  const [b] = await db.select().from(bar).where(eq(bar.ownerUserId, s.user.id)).limit(1);
  return { user: s.user, bar: b ?? null };
}

export const slugValido = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length >= 3 && s.length <= 40;

export function slugDe(nombre: string) {
  return nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
