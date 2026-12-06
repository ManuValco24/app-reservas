'use client';
import { useState, useTransition } from 'react';

import { datosInforme, pdfInforme, type Informe } from '@/app/admin/actions';
import { Card, Stat, button, input } from '@/components/ui';
import { fechaBonita } from '@/lib/dias';

function Tabla({ titulo, cab, filas }: { titulo: string; cab: string; filas: [string, number, number][] }) {
  return (
    <Card title={titulo}>
      <table className="w-full text-left text-sm">
        <thead><tr className="text-zinc-500"><th className="py-1">{cab}</th><th>Reservas</th><th>Comensales</th></tr></thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f[0]} className="border-t border-zinc-100"><td className="py-1.5">{f[0]}</td><td>{f[1]}</td><td>{f[2]}</td></tr>
          ))}
          {filas.length === 0 && <tr><td colSpan={3} className="py-2 text-zinc-500">Sin datos</td></tr>}
        </tbody>
      </table>
    </Card>
  );
}

export function InformeView({ today }: { today: string }) {
  const [desde, setDesde] = useState(today.slice(0, 8) + '01');
  const [hasta, setHasta] = useState(today);
  const [d, setD] = useState<Informe | null>(null);
  const [err, setErr] = useState('');
  const [pdf, setPdf] = useState('');
  const [pending, start] = useTransition();

  const ver = () => start(async () => {
    setErr(''); setPdf('');
    const r = await datosInforme(desde, hasta);
    if (!r) return setErr('Elige unas fechas válidas (la primera no puede ser posterior a la segunda).');
    setD(r);
  });
  const crear = () => start(async () => {
    setErr('');
    const r = await pdfInforme(desde, hasta);
    if (r.ok) { setPdf(r.url); window.open(r.url, '_blank'); } else setErr(r.error);
  });

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium">Desde<input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={input} /></label>
          <label className="text-sm font-medium">Hasta<input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={input} /></label>
          <button disabled={pending} onClick={ver} className={button.primary}>Ver estadísticas</button>
          <button disabled={pending} onClick={crear} className={button.secondary}>{pending ? 'Un momento…' : 'Descargar PDF'}</button>
        </div>
        {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
        {pdf && <p className="mt-3 text-sm">PDF listo: <a className="font-medium text-brand underline" href={pdf} target="_blank" rel="noreferrer">abrir el PDF</a></p>}
      </Card>
      {d && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Reservas" value={d.total} hint="Sin contar canceladas ni rechazadas" />
            <Stat label="Comensales" value={d.comensales} />
          </div>
          <Tabla titulo="Por estado" cab="Estado" filas={d.porEstado.map((r) => [r.estado, r.n, r.personas])} />
          <Tabla titulo="Por zona" cab="Zona" filas={d.porZona.map((r) => [r.zona, r.n, r.personas])} />
          <Tabla titulo="Por hora" cab="Hora" filas={d.porHora.map((r) => [r.hora, r.n, r.personas])} />
          <Tabla titulo="Por día" cab="Día" filas={d.porDia.map((r) => [fechaBonita(r.fecha), r.n, r.personas])} />
        </>
      )}
    </>
  );
}
