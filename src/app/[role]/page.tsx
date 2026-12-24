'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, DataItem } from '@/components/ui/Card';
import { PageTitle, StatusText } from '@/components/ui/Text';

function Dashboard() {
  const { role } = useParams<{ role: string }>();
  return (
    <AppShell role={role}>
      <PageTitle title="Dashboard" description="Sample data to check the design." />
      <Card title="Example box" className="max-w-xl">
        <dl className="grid grid-cols-2 gap-4">
          <DataItem label="Balance" value="25,000 RWF" />
          <DataItem label="Payment" value={<StatusText tone="danger">Not paid</StatusText>} />
          <DataItem label="Lab result" value={<StatusText tone="success">Ready</StatusText>} />
        </dl>
      </Card>
    </AppShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-8">Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}