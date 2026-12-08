'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';

import { eliminarReserva, setEstado } from '@/app/admin/actions';

export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === 'visible' && router.refresh(), 60_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

export function EstadoButtons({ id, estado }: { id: string; estado: string }) {
  const [pending, start] = useTransition();
  const go = (e: 'confirmada' | 'rechazada' | 'llegada') => start(() => setEstado(id, e));
  const inactiva = estado === 'cancelada' || estado === 'caducada';
  const borrar = () => {
    if (window.confirm('¿Seguro que quieres eliminar esta reserva? Esta acción no se puede deshacer.')) start(() => eliminarReserva(id));
  };
  return (
    <div className="flex flex-wrap gap-2">
      {!inactiva && estado === 'confirmada' && (
        <button disabled={pending} onClick={() => go('llegada')} className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Ha llegado</button>
      )}
      {!inactiva && estado !== 'confirmada' && estado !== 'llegada' && (
        <button disabled={pending} onClick={() => go('confirmada')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Confirmar</button>
      )}
      {!inactiva && estado !== 'rechazada' && (
        <button disabled={pending} onClick={() => go('rechazada')} className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-50">Rechazar</button>
      )}
      <button disabled={pending} onClick={borrar} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Eliminar</button>
    </div>
  );
}
