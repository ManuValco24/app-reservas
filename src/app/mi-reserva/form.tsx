'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';

import { buscarReservas } from '@/app/actions';
import { input } from '@/components/ui';
import { fechaBonita } from '@/lib/dias';

type Fila = Awaited<ReturnType<typeof buscarReservas>>[number];

export function MiReserva() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Fila[] | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-6 grid gap-5">
      <form
        onSubmit={(e) => { e.preventDefault(); start(async () => setRows(await buscarReservas(q))); }}
        className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
      >
        <label className="block font-medium">
          Correo o teléfono
          <input className={input} required value={q} maxLength={120} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button disabled={pending} className="rounded-xl bg-brand px-5 py-4 text-lg font-semibold text-white disabled:opacity-50">{pending ? 'Buscando…' : 'Buscar mi reserva'}</button>
      </form>
      {rows && rows.length === 0 && <p className="rounded-xl bg-amber-50 p-3 text-amber-800">No encontramos reservas próximas con esos datos.</p>}
      {rows?.map((r) => (
        <div key={r.id} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-lg font-semibold">{fechaBonita(r.fecha)} · {r.hora}</p>
          <p className="text-zinc-600">{r.comensales} personas · {r.zona} · {r.estado === 'confirmada' ? 'Confirmada' : 'Pendiente'}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link href={`/reserva/${r.id}/modificar`} className="rounded-xl border border-zinc-300 px-4 py-3 text-center font-medium">Modificar reserva</Link>
            <Link href={`/reserva/${r.id}`} className="rounded-xl border border-red-300 px-4 py-3 text-center font-medium text-red-700">Cancelar reserva</Link>
          </div>
        </div>
      ))}
    </div>
  );
}
