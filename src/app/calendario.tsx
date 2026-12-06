'use client';
import { useState } from 'react';

import { diaSemana } from '@/lib/dias';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const CABECERA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const p2 = (n: number) => String(n).padStart(2, '0');

export function Calendario({ value, min, cerrados, diasCerrados, onChange }: { value: string; min: string; cerrados: string[]; diasCerrados: number[]; onChange: (f: string) => void }) {
  const [y0, m0] = value.split('-').map(Number);
  const [y, setY] = useState(y0);
  const [m, setM] = useState(m0 - 1);
  const [miny, minm] = min.split('-').map(Number);
  const hayAnterior = y > miny || (y === miny && m > minm - 1);
  const primero = diaSemana(`${y}-${p2(m + 1)}-01`);
  const total = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const mover = (d: number) => {
    const t = new Date(Date.UTC(y, m + d, 1));
    setY(t.getUTCFullYear());
    setM(t.getUTCMonth());
  };
  const celdas: (number | null)[] = [...Array(primero).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];

  return (
    <div className="mt-2 rounded-xl border border-zinc-300 bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Mes anterior" disabled={!hayAnterior} onClick={() => mover(-1)} className="rounded-lg px-3 py-1 text-xl disabled:opacity-30">‹</button>
        <span className="font-semibold">{MESES[m]} {y}</span>
        <button type="button" aria-label="Mes siguiente" onClick={() => mover(1)} className="rounded-lg px-3 py-1 text-xl">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {CABECERA.map((c) => <span key={c} className="py-1 font-medium text-zinc-500">{c}</span>)}
        {celdas.map((d, i) => {
          if (!d) return <span key={`v${i}`} />;
          const f = `${y}-${p2(m + 1)}-${p2(d)}`;
          const pasado = f < min;
          const cerrado = cerrados.includes(f) || diasCerrados.includes(diaSemana(f));
          const sel = f === value;
          const cls = pasado
            ? 'text-zinc-300'
            : cerrado
              ? 'bg-red-50 text-red-600 line-through'
              : sel
                ? 'bg-brand text-white font-semibold'
                : 'hover:bg-zinc-100';
          return (
            <button type="button" key={f} disabled={pasado} title={cerrado && !pasado ? 'Cerrado' : undefined} onClick={() => onChange(f)} className={`rounded-lg py-2 text-base ${cls} ${sel && cerrado ? 'ring-2 ring-red-500' : ''}`}>
              {d}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-zinc-500"><span className="rounded bg-red-50 px-1 text-red-600 line-through">12</span> Días cerrados</p>
    </div>
  );
}
