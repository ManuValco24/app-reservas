'use client';
import { useState, useTransition } from 'react';

import { guardarAjustes } from '@/app/admin/actions';
import { button, input } from '@/components/ui';
import { DIAS, parseDias } from '@/lib/dias';

export function SettingsForm({ bar }: { bar: { nombre: string; logoUrl: string; enlaceCarta: string; confirmacionAutomatica: boolean; diasCerrados: string; accesoCodigo: string } }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid max-w-lg gap-5"
      action={(fd) =>
        start(async () => {
          const r = await guardarAjustes(fd);
          setMsg(r.ok ? { ok: true, text: 'Ajustes guardados.' } : { ok: false, text: r.error ?? 'Error' });
        })
      }
    >
      <label className="font-medium">Nombre del bar<input name="nombre" required defaultValue={bar.nombre} className={input} /></label>
      <div>
        <p className="font-medium">Logo</p>
        {bar.logoUrl && <img src={bar.logoUrl} alt="" className="mt-2 h-14 w-auto rounded" />}
        <input name="logo" type="file" accept="image/*" className="mt-2 block text-sm" />
      </div>
      <label className="font-medium">Enlace de la carta<input name="enlaceCarta" type="url" placeholder="https://…" defaultValue={bar.enlaceCarta} className={input} /></label>
      <label className="flex items-center gap-3 font-medium">
        <input name="auto" type="checkbox" defaultChecked={bar.confirmacionAutomatica} className="size-5" />
        Confirmación automática al reservar
      </label>
      <p className="-mt-3 text-sm text-zinc-500">Desactivada: las reservas quedan pendientes hasta que las confirmes o rechaces. El cliente recibe siempre un correo con el estado.</p>
      <label className="font-medium">Contraseña de acceso para entrar<input name="accesoCodigo" required defaultValue={bar.accesoCodigo} className={input} /></label>
      <p className="-mt-3 text-sm text-zinc-500">Quien no la sepa no ve las pantallas de entrar ni de registrarse. Dásela solo a quien deba administrar.</p>
      <fieldset>
        <legend className="font-medium">Días de la semana que el bar cierra siempre</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {DIAS.map((d, i) => (
            <label key={i} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="cerrado" value={i} defaultChecked={parseDias(bar.diasCerrados).includes(i)} className="size-4" />{d}
            </label>
          ))}
        </div>
      </fieldset>
      {msg && <p role="status" className={msg.ok ? 'text-emerald-700' : 'text-red-700'}>{msg.text}</p>}
      <button disabled={pending} className={button.primary}>{pending ? 'Guardando…' : 'Guardar'}</button>
    </form>
  );
}
