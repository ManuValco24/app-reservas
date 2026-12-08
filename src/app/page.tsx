import Link from 'next/link';

export const metadata = { title: 'App de reservas' };

export default function Home() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-4xl font-bold tracking-tight">APP DE RESERVAS</h1>
      <p className="mt-4 text-lg text-neutral-600">No se ha asignado ningún establecimiento al cual reservar.</p>
      <Link href="/login" className="mt-8 rounded-lg bg-brand px-6 py-3 font-medium text-white">
        Entrar como administrador
      </Link>
    </main>
  );
}
