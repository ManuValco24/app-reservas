'use server';
import { cookies } from 'next/headers';

import { accesoToken } from '@/lib/acceso';
import { getBar } from '@/lib/bar';

export async function entrarConCodigo(fd: FormData) {
  const code = String(fd.get('codigo') ?? '').trim();
  const bar = await getBar();
  if (!code || code !== bar.accesoCodigo) return { ok: false, error: 'Código incorrecto.' };
  (await cookies()).set('acceso', await accesoToken(bar.accesoCodigo), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 90,
  });
  return { ok: true };
}
