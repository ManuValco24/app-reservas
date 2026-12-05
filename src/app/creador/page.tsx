import { AppPage, Card } from '@/components/ui';

import { CreadorForm } from './form';

export const metadata = { title: 'Creador', robots: { index: false } };

export default function Creador() {
  return (
    <AppPage title="Zona del creador">
      <Card>
        <p className="mb-4 text-sm text-zinc-500">Solo el creador de la app puede cambiar la contraseña para crear cuentas y entrar como administrador.</p>
        <CreadorForm />
      </Card>
    </AppPage>
  );
}
