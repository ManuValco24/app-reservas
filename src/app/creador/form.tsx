'use client';
import { useActionState } from 'react';

import { cambiarAcceso } from './actions';

const input = 'mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2';

export function CreadorForm() {
  const [st, action, pending] = useActionState(cambiarAcceso, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="font-medium">Clave de creador<input name="clave" type="password" required className={input} /></label>
      <label className="font-medium">Nueva contraseña de acceso<input name="nueva" required className={input} /></label>
      <button disabled={pending} className="rounded-lg bg-brand px-4 py-2 font-medium text-white disabled:opacity-60">Cambiar contraseña</button>
      {st && <p className={st.ok ? 'text-green-700' : 'text-red-600'}>{st.msg}</p>}
    </form>
  );
}
