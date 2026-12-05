import { cookies } from 'next/headers';
import type { ReactNode } from 'react';

import { AccesoForm } from './acceso-form';

import { getBar } from '@/lib/bar';
import { accesoToken } from '@/lib/acceso';

/** Muestra el contenido solo si el visitante ya escribió el código de acceso del bar. */
export async function ConAcceso({ children }: { children: ReactNode }) {
  const bar = await getBar();
  const c = (await cookies()).get('acceso')?.value;
  if (bar.accesoCodigo && c !== (await accesoToken(bar.accesoCodigo))) return <AccesoForm>{children}</AccesoForm>;
  return children;
}
