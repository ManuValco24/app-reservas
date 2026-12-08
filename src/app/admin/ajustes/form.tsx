'use client';
import { useState, useTransition } from 'react';

import { guardarAjustes } from '@/app/admin/actions';
import { button, input } from '@/components/ui';
import { DIAS, parseDias } from '@/lib/dias';

export function SettingsForm({ origin, bar }: { origin: string; bar: { slug: string | null; emailAviso: string; nombre: string; logoUrl: string; enlaceCarta: string; confirmacionAutomatica: boolean; diasCerrados: string; accesoCodigo: string; antelacionHoras: number } }) {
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
        <label className="font-medium">Enlace de reservas para tus clientes
          <div className="mt-1 flex items-center gap-1 text-sm"><span className="text-zinc-500">…/b/</span><input name="slug" required defaultValue={bar.slug ?? ''} pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={3} maxLength={40} className={input} /></div>
        </label>
        {bar.slug && <p className="mt-1 break-all text-sm text-zinc-500">Tu enlace: <a className="font-medium text-brand underline" href={`/b/${bar.slug}`} target="_blank">{origin}/b/{bar.slug}</a></p>}
      </div>
      <label className="font-medium">Correo donde recibes los avisos de reservas<input name="emailAviso" type="email" defaultValue={bar.emailAviso} className={input} /></label>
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
      <label className="font-medium">Horas de antelación para reservar (clientes)<input name="antelacion" type="number" min={0} max={72} defaultValue={bar.antelacionHoras} className={input} /></label>
      <p className="-mt-3 text-sm text-zinc-500">El cliente solo puede reservar con estas horas de antelación. 0 = sin límite. Tú, como administrador, puedes reservar siempre.</p>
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
