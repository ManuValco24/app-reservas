'use client';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode, useTransition } from 'react';

import { entrarConCodigo } from './acceso-action';
import { AuthShell, Field, Notice, Submit } from './auth-form';

export function AccesoForm({ children }: { children: ReactNode }) {
  const [dentro, setDentro] = useState(false);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  if (dentro) return children;
  return (
    <AuthShell title="Acceso del administrador" lead="Escribe la contraseña de acceso que te ha dado quien gestiona la app.">
      <form
        className="grid gap-4"
        action={(fd) =>
          start(async () => {
            const r = await entrarConCodigo(fd);
            if (r.ok) {
              setDentro(true);
              router.refresh();
            }
            else setError(r.error ?? 'Error');
          })
        }
      >
        <Field label="Contraseña de acceso" name="codigo" type="password" autoComplete="off" required />
        <Notice error={error} />
        <Submit>Continuar</Submit>
      </form>
    </AuthShell>
  );
}
