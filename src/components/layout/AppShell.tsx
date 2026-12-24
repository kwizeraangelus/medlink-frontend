'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { api, homeFor, User } from '@/lib/api';
import { menus } from './menu';
import { Sidebar } from './Sidebar';

export function AppShell({ role, children }: { role: string; children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    api<{ roles: string[] }>('/auth/me')
      .then((me) => {
        if (!me.roles.some((r) => homeFor[r] === role)) return router.replace('/login');
        setUser(JSON.parse(sessionStorage.getItem('user')!));
      })
      .catch(() => router.replace('/login'));
  }, [role, router]);

  if (!user) return <p className="p-8">Loading…</p>;

  return (
    <>
      <Sidebar items={menus[role] ?? []} userName={user.fullName}
        onSignOut={() => { sessionStorage.clear(); router.replace('/login'); }} />
      <main className="p-6 md:ml-60 md:p-8">{children}</main>
    </>
  );
}