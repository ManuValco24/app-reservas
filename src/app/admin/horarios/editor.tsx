'use client';
import { useState, useTransition } from 'react';

import { addHora, delHora, delZona, renombrarZona, setMaxComensales, setMesas, setZonaDias } from '@/app/admin/actions';
import { Card, button, input } from '@/components/ui';
import { DIAS, ENTRE_SEMANA, FIN_DE_SEMANA } from '@/lib/dias';

type Hora = { id: string; hora: string; mesas: number; maxComensales: number };

export function ZonaEditor({ zona, horas }: { zona: { id: string; nombre: string; dias: number[] }; horas: Hora[] }) {
  const [dias, setDias] = useState(zona.dias);
  const [nombre, setNombre] = useState(zona.nombre);
  const [hora, setHora] = useState('');
  const [mesas, setM] = useState(5);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();

  const guardarDias = (d: number[]) => {
    setDias(d);
    start(() => setZonaDias(zona.id, d));
  };
  const chip = (on: boolean) =>
    `rounded-lg border px-3 py-2 text-sm font-medium ${on ? 'border-brand bg-brand text-white' : 'border-zinc-300 bg-white text-zinc-700'}`;

  return (
    <Card title={zona.nombre} action={dias.length === 0 ? <span className="text-sm text-red-700">Desactivada todos los días</span> : null}>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">Nombre de la zona
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} className={`${input} w-52`} />
        </label>
        <button type="button" disabled={pending || !nombre.trim() || nombre === zona.nombre} className={button.secondary}
          onClick={() => start(async () => { const r = await renombrarZona(zona.id, nombre); setErr(r.ok ? '' : r.error ?? 'Error'); })}>Guardar nombre</button>
        <button type="button" disabled={pending} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
          onClick={() => { if (window.confirm(`¿Quitar la zona «${zona.nombre}» y sus horas? Las reservas ya hechas se conservan.`)) start(() => delZona(zona.id)); }}>Quitar zona</button>
      </div>
      <p className="font-medium">Días en que se puede reservar</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {DIAS.map((n, i) => (
          <button key={i} type="button" disabled={pending} className={chip(dias.includes(i))} onClick={() => guardarDias(dias.includes(i) ? dias.filter((x) => x !== i) : [...dias, i])}>
            {n.slice(0, 3)}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <button type="button" className={button.secondary} onClick={() => guardarDias([0, 1, 2, 3, 4, 5, 6])}>Todos los días</button>
        <button type="button" className={button.secondary} onClick={() => guardarDias(ENTRE_SEMANA)}>Solo entre semana</button>
        <button type="button" className={button.secondary} onClick={() => guardarDias(FIN_DE_SEMANA)}>Solo fines de semana</button>
        <button type="button" className={button.secondary} onClick={() => guardarDias([])}>Desactivar zona</button>
      </div>

      <p className="mt-6 font-medium">Horas, mesas y comensales por reserva</p>
      <p className="text-sm text-zinc-500">Comensales «0» = abierto: el cliente elige (hasta 20). Con un número, es el máximo por reserva a esa hora.</p>
      {horas.length === 0 && <p className="mt-2 text-sm text-zinc-500">Aún no hay horas: añade la primera.</p>}
      <ul className="mt-2 divide-y divide-zinc-100">
        {horas.map((h) => (
          <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <span className="text-lg font-medium">{h.hora}</span>
            <span className="flex flex-wrap items-center gap-2 text-sm">
              <input
                type="number" min={1} max={99} defaultValue={h.mesas} aria-label={`Mesas a las ${h.hora}`}
                className="w-20 rounded-lg border border-zinc-300 px-2 py-1.5"
                onBlur={(e) => Number(e.target.value) !== h.mesas && start(() => setMesas(h.id, Number(e.target.value)))}
              />
              mesas
              <input
                type="number" min={0} max={20} defaultValue={h.maxComensales} aria-label={`Máximo de comensales a las ${h.hora}`}
                className="w-20 rounded-lg border border-zinc-300 px-2 py-1.5"
                onBlur={(e) => Number(e.target.value) !== h.maxComensales && start(() => setMaxComensales(h.id, Number(e.target.value)))}
              />
              comensales
              <button type="button" disabled={pending} className="rounded-lg border border-red-300 px-3 py-1.5 text-red-700" onClick={() => start(() => delHora(h.id))}>Quitar</button>
            </span>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setErr('');
          start(async () => {
            const r = await addHora(zona.id, hora, mesas);
            if (r.ok) setHora(''); else setErr(r.error ?? 'Error');
          });
        }}
      >
        <label className="text-sm font-medium">Hora<input type="time" required value={hora} onChange={(e) => setHora(e.target.value)} className={input} /></label>
        <label className="text-sm font-medium">Mesas<input type="number" min={1} max={99} value={mesas} onChange={(e) => setM(Number(e.target.value))} className={`${input} w-24`} /></label>
        <button disabled={pending} className={button.primary}>Añadir hora</button>
      </form>
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
    </Card>
  );
}
