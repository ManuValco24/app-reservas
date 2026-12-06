'use client';
import { useState, useTransition } from 'react';

import { addZona } from '@/app/admin/actions';
import { Card, button, input } from '@/components/ui';

export function NuevaZona({ zonas }: { zonas: { id: string; nombre: string }[] }) {
  const [nombre, setNombre] = useState('');
  const [copiar, setCopiar] = useState('');
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  return (
    <Card title="Añadir una zona">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault(); setErr('');
          start(async () => { const r = await addZona(nombre, copiar); if (r.ok) setNombre(''); else setErr(r.error ?? 'Error'); });
        }}
      >
        <label className="text-sm font-medium">Nombre<input required value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} className={input} placeholder="Ej.: Barra, Sala privada" /></label>
        <label className="text-sm font-medium">Copiar días y horas de
          <select value={copiar} onChange={(e) => setCopiar(e.target.value)} className={input}>
            <option value="">Ninguna (empezar vacía)</option>
            {zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
          </select>
        </label>
        <button disabled={pending} className={button.primary}>Añadir zona</button>
      </form>
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
    </Card>
  );
}
