'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MenuItem } from './menu';

type Props = { items: MenuItem[]; userName: string; onSignOut: () => void };

export function Sidebar({ items, userName, onSignOut }: Props) {
  const path = usePathname();
  return (
    <aside className="flex flex-col border-b border-gray-200 bg-white/70 p-4 backdrop-blur-md md:fixed md:inset-y-0 md:left-0 md:w-60 md:border-b-0 md:border-r">
      <p className="mb-4 flex items-center gap-2 text-xl font-semibold md:mb-8">
        <span className="size-3 rounded-full bg-brand" /> MedLink
      </p>
      <nav className="flex gap-1 overflow-x-auto md:flex-col">
        {items.map((item) => (
          <Link key={item.href} href={item.href} aria-current={path === item.href ? 'page' : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 font-medium ${path === item.href ? 'bg-brand' : 'hover:bg-brand-soft md:hover:translate-x-1'}`}>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-4 flex items-center justify-between gap-3 md:mt-auto md:block">
        <p className="text-sm text-muted">{userName}</p>
        <button onClick={onSignOut} className="rounded-lg px-3 py-2 font-medium text-danger hover:bg-red-50 md:-ml-3 md:mt-1">
          Sign out
        </button>
      </div>
    </aside>
  );
}