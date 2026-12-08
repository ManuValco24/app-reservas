import { notFound } from 'next/navigation';

import { BarBooking } from '@/app/bar-booking';
import { getBarBySlug } from '@/lib/bar';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const b = await getBarBySlug((await params).slug);
  return { title: b ? `Reservar mesa · ${b.nombre}` : 'Reservar mesa' };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const b = await getBarBySlug((await params).slug);
  if (!b) notFound();
  return (
    <>
      {b.enlaceCarta && (
        <a
          href={b.enlaceCarta}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed right-16 top-0 z-20 flex h-16 items-center text-sm font-semibold text-brand hover:underline md:left-6 md:right-auto"
        >
          Ver la carta
        </a>
      )}
      <BarBooking bar={b} />
    </>
  );
}
