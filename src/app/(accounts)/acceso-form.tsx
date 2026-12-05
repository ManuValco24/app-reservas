'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { entrarConCodigo } from './acceso-action';
import { AuthShell, Field, Notice, Submit } from './auth-form';

export function AccesoForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  return (
    <AuthShell title="Acceso del administrador" lead="Escribe la contraseña de acceso que te ha dado el bar.">
      <form
        className="grid gap-4"
        action={(fd) =>
          start(async () => {
            const r = await entrarConCodigo(fd);
            if (r.ok) router.refresh();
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
