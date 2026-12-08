'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';

import { getTaken, modificarReserva, reservar } from '@/app/actions';
import { Calendario } from '@/app/calendario';
import { input } from '@/components/ui';
import { diaSemana, fechaBonita } from '@/lib/dias';

type Zona = { id: string; nombre: string; dias: number[] };
type Editar = { id: string; fecha: string; hora: string; zona: string; comensales: number; nombre: string; telefono: string; email: string };
type Horario = { id: string; zonaId: string; hora: string; mesas: number; maxComensales: number };

const sumarH = (t: string, h: number) => { const m = Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) + h * 60; return m >= 1440 ? '99:99' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

const chip = (on: boolean) =>
  `rounded-xl border px-4 py-3 text-base font-medium transition-colors ${on ? 'border-brand bg-brand text-white' : 'border-zinc-300 bg-white hover:bg-zinc-50'}`;

export function BookingForm({ barId, zonas, horarios, today, nowTime, antelacion, cerrados, diasCerrados, editar }: { barId: string; editar?: Editar; zonas: Zona[]; horarios: Horario[]; today: string; nowTime: string; antelacion: number; cerrados: string[]; diasCerrados: number[] }) {
  const router = useRouter();
  const [fecha, setFecha] = useState(editar?.fecha ?? today);
  const [zonaId, setZonaId] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [revisar, setRevisar] = useState(false);
  const [hora, setHora] = useState(editar?.hora ?? '');
  const [comensales, setComensales] = useState(editar?.comensales ?? 2);
  const [nombre, setNombre] = useState(editar?.nombre ?? '');
  const [telefono, setTelefono] = useState(editar?.telefono ?? '');
  const [email, setEmail] = useState(editar?.email ?? '');
  const [taken, setTaken] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    getTaken(fecha, barId).then((rows) => {
      if (alive) setTaken(Object.fromEntries(rows.map((r) => [`${r.zona}|${r.hora}`, Number(r.n)])));
    });
    return () => { alive = false; };
  }, [fecha]);

  const dia = diaSemana(fecha);
  const cerrado = cerrados.includes(fecha) || diasCerrados.includes(dia);
  const zonasDia = cerrado ? [] : zonas.filter((z) => z.dias.includes(dia));
  const zonaActual = zonasDia.find((z) => z.id === zonaId) ?? zonasDia.find((z) => z.nombre === editar?.zona) ?? zonasDia[0];
  const zona = zonaActual?.id ?? '';

  const limite = sumarH(nowTime, antelacion);
  const sinMargen = fecha === today && antelacion > 0 ? horarios.filter((h) => h.zonaId === zona && h.hora > nowTime && h.hora < limite) : [];
  const horas = horarios.filter(
    (h) => h.zonaId === zona && (taken[`${zonaActual?.nombre}|${h.hora}`] ?? 0) - (editar && fecha === editar.fecha && zonaActual?.nombre === editar.zona && h.hora === editar.hora ? 1 : 0) < h.mesas && (fecha !== today || h.hora >= limite),
  );

  const maxC = horas.find((h) => h.hora === hora)?.maxComensales || 20;
  const comensalesOk = Math.min(comensales, maxC);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!hora) return setError('Elige una hora.');
    if (comensales > maxC) setComensales(maxC);
    setRevisar(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function confirmar() {
    setError('');
    start(async () => {
      const datos = { fecha, hora, comensales: comensalesOk, zonaId: zona, nombre, telefono, email };
      const r = editar ? await modificarReserva(editar.id, datos) : await reservar(datos);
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
          <dt className="text-zinc-500">Comensales</dt><dd className="font-medium">{comensalesOk}</dd>
          <dt className="text-zinc-500">Nombre</dt><dd className="font-medium">{nombre}</dd>
          <dt className="text-zinc-500">Teléfono</dt><dd className="font-medium">{telefono}</dd>
          <dt className="text-zinc-500">Correo</dt><dd className="break-all font-medium">{email}</dd>
        </dl>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={pending} onClick={confirmar} className="rounded-xl bg-brand px-5 py-4 text-lg font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50">
          {pending ? 'Guardando…' : editar ? 'Guardar cambios' : 'Confirmar reserva'}
        </button>
        <button disabled={pending} onClick={() => setRevisar(false)} className="rounded-xl border border-zinc-300 px-5 py-3 font-medium">Modificar datos</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div>
        <p className="font-medium">Fecha</p>
        <button type="button" onClick={() => setAbierto(!abierto)} className={`${input} flex items-center justify-between text-left`}>
          <span>{fechaBonita(fecha)}</span><span aria-hidden>📅</span>
        </button>
        {abierto && <Calendario value={fecha} min={today} cerrados={cerrados} diasCerrados={diasCerrados} onChange={(f) => { setFecha(f); setHora(''); setZonaId(''); setAbierto(false); }} />}
      </div>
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
            {sinMargen.length > 0 && (
              <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Solo se puede reservar hasta {antelacion} h antes. Las horas de hoy anteriores a las {limite} ya no están disponibles. Para reservar antes, llama al bar.</p>
            )}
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
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium leading-relaxed text-amber-900">
        ⏱️ IMPORTANTE: Tu mesa se mantendrá reservada durante 20 minutos desde la hora indicada. Si no te presentas dentro de ese tiempo, la reserva quedará cancelada y la mesa volverá a estar disponible.
      </p>
      <div>
        <p className="font-medium">Comensales{maxC < 20 && <span className="text-sm font-normal text-zinc-500"> (máximo {maxC} a esta hora)</span>}</p>
        <div className="mt-2 flex items-center justify-center gap-4">
          <button type="button" aria-label="Menos" className={chip(false)} onClick={() => setComensales(Math.max(1, comensalesOk - 1))}>−</button>
          <span className="w-8 text-center text-2xl font-semibold">{comensalesOk}</span>
          <button type="button" aria-label="Más" className={chip(false)} onClick={() => setComensales(Math.min(maxC, comensalesOk + 1))}>+</button>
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
        {editar ? 'Revisar cambios' : 'Reservar mesa'}
      </button>
    </form>
  );
}
