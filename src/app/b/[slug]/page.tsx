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
  return <BarBooking bar={b} />;
}
