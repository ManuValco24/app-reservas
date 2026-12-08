import { BarBooking } from '@/app/bar-booking';
import { getBar } from '@/lib/bar';

export const metadata = { title: 'Reservar mesa' };

export default async function Home() {
  return <BarBooking bar={await getBar()} />;
}
