import { eq } from 'drizzle-orm';

import { CrearBar } from '@/app/admin/crear-bar';
import { AppPage } from '@/components/ui';
import { db } from '@/db';
import { bar } from '@/db/schema';
import { isAdmin } from '@/lib/admin';
import { currentSession } from '@/lib/auth';

/** Pantalla de una cuenta nueva que aún no tiene establecimiento. */
export async function SinBar() {
  const s = await currentSession();
  const [main] = await db.select({ owner: bar.ownerUserId }).from(bar).where(eq(bar.id, 'main')).limit(1);
  const reclamar = !!s && isAdmin(s.user) && !!main && !main.owner;
  return (
    <AppPage title="Tu establecimiento" description="Cada cuenta tiene su propio enlace de reservas y su propio panel.">
      <CrearBar reclamar={reclamar} />
    </AppPage>
  );
}
