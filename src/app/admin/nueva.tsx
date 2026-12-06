'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { reservaAdmin } from '@/app/admin/actions';
import { Card, button, input } from '@/components/ui';

export function NuevaReserva({ fecha, zonas }: { fecha: string; zonas: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ fecha, hora: '21:00', comensales: 2, zona: zonas[0] ?? '', nombre: '', telefono: '', email: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const set = (k: string, v: string | number) => setF((x) => ({ ...x, [k]: v }));

  if (!open) return <button className={button.primary} onClick={() => { set('fecha', fecha); setMsg(''); setOpen(true); }}>+ Nueva reserva</button>;
  return (
    <Card title="Nueva reserva (como administrador)" action={<button className="text-sm underline" onClick={() => setOpen(false)}>Cerrar</button>}>
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault(); setErr(''); setMsg('');
          start(async () => {
            const r = await reservaAdmin(f);
            if (r.ok) { setMsg('Reserva guardada y confirmada.'); setF((x) => ({ ...x, nombre: '', telefono: '', email: '' })); router.push(`/admin?fecha=${f.fecha}`); router.refresh(); }
            else setErr(r.error ?? 'Error');
          });
        }}
      >
        <label className="text-sm font-medium">Fecha<input type="date" required className={input} value={f.fecha} onChange={(e) => set('fecha', e.target.value)} /></label>
        <label className="text-sm font-medium">Hora<input type="time" required className={input} value={f.hora} onChange={(e) => set('hora', e.target.value)} /></label>
        <label className="text-sm font-medium">Zona
          <select className={input} value={f.zona} onChange={(e) => set('zona', e.target.value)}>{zonas.map((z) => <option key={z}>{z}</option>)}</select>
        </label>
        <label className="text-sm font-medium">Comensales<input type="number" min={1} max={99} required className={input} value={f.comensales} onChange={(e) => set('comensales', Number(e.target.value))} /></label>
        <label className="text-sm font-medium">Nombre<input required maxLength={80} className={input} value={f.nombre} onChange={(e) => set('nombre', e.target.value)} /></label>
        <label className="text-sm font-medium">Teléfono<input type="tel" maxLength={25} className={input} value={f.telefono} onChange={(e) => set('telefono', e.target.value)} /></label>
        <label className="text-sm font-medium sm:col-span-2">Correo (opcional, para avisar al cliente)<input type="email" maxLength={120} className={input} value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
        <div className="sm:col-span-2">
          <button disabled={pending} className={button.primary}>{pending ? 'Guardando…' : 'Guardar reserva'}</button>
          {msg && <span role="status" className="ml-3 text-sm text-emerald-700">{msg}</span>}
          {err && <span role="alert" className="ml-3 text-sm text-red-700">{err}</span>}
        </div>
      </form>
    </Card>
  );
}
