'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { CountBox } from '@/components/ui/CountBox';
import { Table, type Column } from '@/components/ui/Table';
import { PageTitle, StatusText } from '@/components/ui/Text';
import { ProfileGate } from '@/components/ProfileGate';
import { api } from '@/lib/api';
import { rwf } from '@/lib/money';

type Row = {
  invoiceId: string; invoiceNumber: string; status: string;
  service: string; amount: string; whenToPay: 'PAY_NOW' | 'PAY_AFTER_SERVICE';
};

const columns: Column<Row>[] = [
  { header: 'Invoice', cell: (r) => r.invoiceNumber },
  { header: 'Service', cell: (r) => r.service },
  { header: 'When to pay', cell: (r) => (r.whenToPay === 'PAY_NOW' ? 'Now' : 'After the service') },
  { header: 'Amount', align: 'right', cell: (r) => rwf(r.amount) },
  {
    header: 'Invoice status',
    cell: (r) => (
      <StatusText tone={r.status === 'PAID' ? 'success' : 'danger'}>
        {r.status.replace('_', ' ').toLowerCase()}
      </StatusText>
    ),
  },
];

function Bills() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Row[]>('/portal/invoices').then(setRows).catch((e: Error) => setError(e.message));
  }, []);

  const invoices = new Map(rows.map((r) => [r.invoiceId, r.status]));
  const unpaid = [...invoices.values()].filter((s) => s !== 'PAID').length;

  return (
    <>
      <PageTitle title="My bills" description="What you are paying for, and its status." />
      {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
      <div className="mb-6 grid max-w-md grid-cols-2 gap-4">
        <CountBox label="Invoices" count={invoices.size} />
        <CountBox label="Not fully paid" count={unpaid} />
      </div>
      <Table columns={columns} rows={rows} rowKey={(_, i) => i} empty="You have no bills." />
    </>
  );
}

export default function Page() {
  return (
    <AppShell role="patient">
  <ProfileGate>
    <Bills />
  </ProfileGate>
</AppShell>
  );
}