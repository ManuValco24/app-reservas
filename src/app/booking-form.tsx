'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';

import { getTaken, reservar } from '@/app/actions';
import { input } from '@/components/ui';
import { diaSemana, fechaBonita } from '@/lib/dias';

type Zona = { id: string; nombre: string; dias: number[] };
type Horario = { id: string; zonaId: string; hora: string; mesas: number };

const chip = (on: boolean) =>
  `rounded-xl border px-4 py-3 text-base font-medium transition-colors ${on ? 'border-brand bg-brand text-white' : 'border-zinc-300 bg-white hover:bg-zinc-50'}`;

export function BookingForm({ zonas, horarios, today, nowTime, cerrados, diasCerrados }: { zonas: Zona[]; horarios: Horario[]; today: string; nowTime: string; cerrados: string[]; diasCerrados: number[] }) {
  const router = useRouter();
  const [fecha, setFecha] = useState(today);
  const [zonaId, setZonaId] = useState('');
  const [revisar, setRevisar] = useState(false);
  const [hora, setHora] = useState('');
  const [comensales, setComensales] = useState(2);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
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

  const dia = diaSemana(fecha);
  const cerrado = cerrados.includes(fecha) || diasCerrados.includes(dia);
  const zonasDia = cerrado ? [] : zonas.filter((z) => z.dias.includes(dia));
  const zonaActual = zonasDia.find((z) => z.id === zonaId) ?? zonasDia[0];
  const zona = zonaActual?.id ?? '';

  const horas = horarios.filter(
    (h) => h.zonaId === zona && (taken[`${zonaActual?.nombre}|${h.hora}`] ?? 0) < h.mesas && (fecha !== today || h.hora > nowTime),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!hora) return setError('Elige una hora.');
    setRevisar(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function confirmar() {
    setError('');
    start(async () => {
      const r = await reservar({ fecha, hora, comensales, zonaId: zona, nombre, telefono, email });
      if (r.ok) router.push(`/reserva/${r.id}`);
      else { setError(r.error); setRevisar(false); }
    });
  }

  if (revisar) {
    return (
      <div className="mt-6 grid gap-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-semibold">¿Es correcta tu reserva?</h2>
        <dl className="grid grid-cols-2 gap-3 text-base">
          <dt className="text-zinc-500">Fecha</dt><dd className="font-medium">{fechaBonita(fecha)}</dd>
          <dt className="text-zinc-500">Hora</dt><dd className="font-medium">{hora}</dd>
          <dt className="text-zinc-500">Zona</dt><dd className="font-medium">{zonaActual?.nombre}</dd>
          <dt className="text-zinc-500">Comensales</dt><dd className="font-medium">{comensales}</dd>
          <dt className="text-zinc-500">Nombre</dt><dd className="font-medium">{nombre}</dd>
          <dt className="text-zinc-500">Teléfono</dt><dd className="font-medium">{telefono}</dd>
          <dt className="text-zinc-500">Correo</dt><dd className="break-all font-medium">{email}</dd>
        </dl>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={pending} onClick={confirmar} className="rounded-xl bg-brand px-5 py-4 text-lg font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50">
          {pending ? 'Reservando…' : 'Confirmar reserva'}
        </button>
        <button disabled={pending} onClick={() => setRevisar(false)} className="rounded-xl border border-zinc-300 px-5 py-3 font-medium">Modificar datos</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <label className="block font-medium">
        Fecha
        <input type="date" className={input} min={today} value={fecha} required onChange={(e) => { setFecha(e.target.value); setHora(''); setZonaId(''); }} />
      </label>
      {cerrado ? (
        <p className="rounded-xl bg-amber-50 p-3 text-amber-800">El bar está cerrado ese día. Elige otra fecha.</p>
      ) : zonasDia.length === 0 ? (
        <p className="rounded-xl bg-zinc-100 p-3 text-zinc-600">No hay zonas disponibles ese día. Elige otra fecha.</p>
      ) : (
        <>
          <div>
            <p className="font-medium">Zona</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {zonasDia.map((z) => (
                <button type="button" key={z.id} className={chip(zona === z.id)} onClick={() => { setZonaId(z.id); setHora(''); }}>{z.nombre}</button>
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
        </>
      )}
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
      <label className="block font-medium">
        Correo electrónico
        <input className={input} required type="email" value={email} maxLength={120} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
        <span className="mt-1 block text-sm font-normal text-zinc-500">Te enviaremos la confirmación aquí.</span>
      </label>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={cerrado || zonasDia.length === 0} className="rounded-xl bg-brand px-5 py-4 text-lg font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50">
        Reservar mesa
      </button>
    </form>
  );
}
