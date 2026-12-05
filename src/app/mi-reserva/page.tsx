import { MiReserva } from './form';

export const metadata = { title: 'Mi reserva' };

export default function Page() {
  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <h1 className="text-center font-display text-3xl font-semibold tracking-tight">Mi reserva</h1>
      <p className="mt-1 text-center text-zinc-600">Escribe el correo o el teléfono con el que reservaste para modificarla o cancelarla.</p>
      <MiReserva />
    </main>
  );
}
