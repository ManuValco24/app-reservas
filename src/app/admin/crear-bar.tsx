'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { crearBar } from '@/app/admin/crear-actions';
import { Card, button, input } from '@/components/ui';

export function CrearBar({ reclamar }: { reclamar: boolean }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  return (
    <Card title="Crea tu establecimiento">
      <form
        className="grid max-w-lg gap-4"
        action={(fd) =>
          start(async () => {
            const r = await crearBar(fd);
            if (r.ok) router.refresh();
            else setErr(r.error ?? 'Error');
          })
        }
      >
        {reclamar ? (
          <p className="text-sm text-zinc-600">Tu cuenta es la del bar que ya existe: se conservan sus reservas, zonas y ajustes.</p>
        ) : (
          <>
            <label className="font-medium">Nombre del establecimiento<input name="nombre" required maxLength={80} className={input} /></label>
            <p className="-mt-2 text-sm text-zinc-500">Con él se crea el enlace donde tus clientes reservan. Podrás cambiarlo en Ajustes.</p>
          </>
        )}
        {err && <p role="alert" className="text-red-700">{err}</p>}
        <button disabled={pending} className={button.primary}>{pending ? 'Creando…' : reclamar ? 'Usar mi bar' : 'Crear y obtener mi enlace'}</button>
      </form>
    </Card>
  );
}
