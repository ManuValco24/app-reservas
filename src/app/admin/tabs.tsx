import Link from 'next/link';

const tabs = [
  { href: '/admin', label: 'Reservas' },
  { href: '/admin/informe', label: 'Informes PDF' },
  { href: '/admin/horarios', label: 'Zonas y horas' },
  { href: '/admin/cierres', label: 'Días cerrados' },
  { href: '/admin/ajustes', label: 'Ajustes' },
];

export function AdminTabs({ active }: { active: string }) {
  return (
    <nav className="-mt-2 flex gap-1 overflow-x-auto border-b border-zinc-200">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium ${t.href === active ? 'border-brand text-brand' : 'border-transparent text-zinc-600 hover:text-zinc-900'}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
