'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

// El menú del móvil: se cierra al elegir una opción o al cambiar de página.
export function MobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="relative md:hidden">
      <button
        type="button"
        aria-label="Menú"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-md p-2 text-zinc-700 hover:bg-zinc-100"
      >
        <svg aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <nav onClick={() => setOpen(false)} className="absolute right-0 mt-2 grid w-56 gap-1 rounded-xl border border-zinc-200 bg-white p-2 shadow-lg">
          {children}
        </nav>
      )}
    </div>
  );
}
