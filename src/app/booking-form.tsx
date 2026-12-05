'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';

import { getTaken, reservar } from '@/app/actions';
import { input } from '@/components/ui';

type Zona = { id: string; nombre: string };
type Horario = { id: string; zonaId: string; hora: string; mesas: number };

const chip = (on: boolean) =>
  `rounded-xl border px-4 py-3 text-base font-medium transition-colors ${on ? 'border-brand bg-brand text-white' : 'border-zinc-300 bg-white hover:bg-zinc-50'}`;

export function BookingForm({ zonas, horarios, today, nowTime }: { zonas: Zona[]; horarios: Horario[]; today: string; nowTime: string }) {
  const router = useRouter();
  const [fecha, setFecha] = useState(today);
  const [zonaId, setZonaId] = useState(zonas[0]?.id ?? '');
  const [hora, setHora] = useState('');
  const [comensales, setComensales] = useState(2);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [taken, setTaken] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    getTaken(fecha).then((rows) => {
      if (alive) setTaken(Object.fromEntries(rows.map((r) => [`${r.zona}|${r.hora}`, Number(r.n)])));
    });
    return () => { alive = false; };
  }, [fecha]);

  const horas = horarios.filter(
    (h) => h.zonaId === zonaId && (taken[`${zonas.find((z) => z.id === zonaId)?.nombre}|${h.hora}`] ?? 0) < h.mesas && (fecha !== today || h.hora > nowTime),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!hora) return setError('Elige una hora.');
    start(async () => {
      const r = await reservar({ fecha, hora, comensales, zonaId, nombre, telefono });
      if (r.ok) router.push(`/reserva/${r.id}`);
      else setError(r.error);
    });
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <label className="block font-medium">
        Fecha
        <input type="date" className={input} min={today} value={fecha} required onChange={(e) => { setFecha(e.target.value); setHora(''); }} />
      </label>
      <div>
        <p className="font-medium">Zona</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {zonas.map((z) => (
            <button type="button" key={z.id} className={chip(zonaId === z.id)} onClick={() => { setZonaId(z.id); setHora(''); }}>{z.nombre}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="font-medium">Hora</p>
        {horas.length === 0 ? (
          <p className="mt-2 rounded-xl bg-zinc-100 p-3 text-sm text-zinc-600">No quedan horas libres en esta zona para ese día.</p>
        ) : (
          <div className="mt-2 grid grid-cols-3 gap-2">
            {horas.map((h) => (
              <button type="button" key={h.id} className={chip(hora === h.hora)} onClick={() => setHora(h.hora)}>{h.hora}</button>
            ))}
          </div>
        )}
      </div>
      <div>
        <p className="font-medium">Comensales</p>
        <div className="mt-2 flex items-center gap-4">
          <button type="button" aria-label="Menos" className={chip(false)} onClick={() => setComensales((n) => Math.max(1, n - 1))}>−</button>
          <span className="w-8 text-center text-2xl font-semibold">{comensales}</span>
          <button type="button" aria-label="Más" className={chip(false)} onClick={() => setComensales((n) => Math.min(20, n + 1))}>+</button>
        </div>
      </div>
      <label className="block font-medium">
        Nombre
        <input className={input} required value={nombre} maxLength={80} autoComplete="name" onChange={(e) => setNombre(e.target.value)} />
      </label>
      <label className="block font-medium">
        Teléfono
        <input className={input} required type="tel" value={telefono} maxLength={25} autoComplete="tel" onChange={(e) => setTelefono(e.target.value)} />
      </label>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={pending} className="rounded-xl bg-brand px-5 py-4 text-lg font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50">
        {pending ? 'Reservando…' : 'Reservar mesa'}
      </button>
    </form>
  );
}
