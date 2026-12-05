'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { cancelarReserva } from '@/app/actions';

export function CancelButton({ id }: { id: string }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [pending, start] = useTransition();
  if (!ask) {
    return <button onClick={() => setAsk(true)} className="rounded-xl border border-red-300 px-5 py-3 font-medium text-red-700 hover:bg-red-50">Cancelar reserva</button>;
  }
  return (
    <div className="grid gap-2 sm:col-span-2">
      <p className="text-center font-medium">¿Seguro que quieres cancelar tu reserva?</p>
      <button disabled={pending} onClick={() => start(async () => { await cancelarReserva(id); router.refresh(); })} className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white disabled:opacity-50">
        {pending ? 'Cancelando…' : 'Sí, cancelar'}
      </button>
      <button disabled={pending} onClick={() => setAsk(false)} className="rounded-xl border border-zinc-300 px-5 py-3 font-medium">No, mantenerla</button>
    </div>
  );
}
