'use client';
import { useState, useTransition } from 'react';

import { addCierre, delCierre } from '@/app/admin/actions';
import { Card, EmptyState, button, input } from '@/components/ui';
import { fechaBonita } from '@/lib/dias';

export function CierresEditor({ rows, today }: { rows: { fecha: string; motivo: string }[]; today: string }) {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [motivo, setMotivo] = useState('');
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  return (
    <>
      <Card title="Cerrar un día o varios">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setErr('');
            start(async () => {
              const r = await addCierre(desde, hasta, motivo);
              if (r.ok) { setDesde(''); setHasta(''); setMotivo(''); } else setErr(r.error ?? 'Error');
            });
          }}
        >
          <label className="text-sm font-medium">Desde<input type="date" required min={today} value={desde} onChange={(e) => setDesde(e.target.value)} className={input} /></label>
          <label className="text-sm font-medium">Hasta (opcional)<input type="date" min={desde || today} value={hasta} onChange={(e) => setHasta(e.target.value)} className={input} /></label>
          <label className="min-w-40 flex-1 text-sm font-medium">Motivo (opcional)<input value={motivo} maxLength={100} placeholder="Vacaciones, festivo…" onChange={(e) => setMotivo(e.target.value)} className={input} /></label>
          <button disabled={pending} className={button.primary}>Cerrar</button>
        </form>
        {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
        <p className="mt-3 text-sm text-zinc-500">Los cierres semanales (por ejemplo, todos los lunes) se marcan en Ajustes.</p>
      </Card>
      <Card title="Próximos días cerrados">
        {rows.length === 0 ? (
          <EmptyState title="No hay días cerrados" text="El bar aparece abierto todos los días." />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {rows.map((r) => (
              <li key={r.fecha} className="flex items-center justify-between gap-3 py-2.5">
                <span><b>{fechaBonita(r.fecha)}</b>{r.motivo && <span className="text-zinc-600"> · {r.motivo}</span>}</span>
                <button disabled={pending} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm" onClick={() => start(() => delCierre(r.fecha))}>Reabrir</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
