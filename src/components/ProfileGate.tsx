'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';

export function ProfileGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api<{ profileComplete: string }>('/portal/me').then((p) => {
      if (p.profileComplete === 'yes') setReady(true);
      else router.replace('/complete-profile');
    });
  }, [router]);

  return ready ? <>{children}</> : <p>Loading…</p>;
}