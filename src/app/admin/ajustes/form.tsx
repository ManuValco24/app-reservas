'use client';
import { useState, useTransition } from 'react';

import { guardarAjustes } from '@/app/admin/actions';
import { button, input } from '@/components/ui';

export function SettingsForm({ bar }: { bar: { nombre: string; logoUrl: string; enlaceCarta: string; confirmacionAutomatica: boolean; whatsappPhoneId: string } }) {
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
      <p className="-mt-3 text-sm text-zinc-500">Desactivada: las reservas quedan pendientes hasta que las confirmes o rechaces.</p>
      <label className="font-medium">Identificador del número de WhatsApp<input name="whatsappPhoneId" defaultValue={bar.whatsappPhoneId} className={input} /></label>
      {msg && <p role="status" className={msg.ok ? 'text-emerald-700' : 'text-red-700'}>{msg.text}</p>}
      <button disabled={pending} className={button.primary}>{pending ? 'Guardando…' : 'Guardar'}</button>
    </form>
  );
}
