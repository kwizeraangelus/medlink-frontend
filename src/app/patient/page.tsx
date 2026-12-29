'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { CountBox } from '@/components/ui/CountBox';
import { Table, type Column } from '@/components/ui/Table';
import { PageTitle, StatusText } from '@/components/ui/Text';
import { ProfileGate } from '@/components/ProfileGate';
import { api } from '@/lib/api';
import { rwf } from '@/lib/money';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';

type Row = {
  invoiceId: string; invoiceNumber: string; status: string;
  service: string; amount: string; whenToPay: 'PAY_NOW' | 'PAY_AFTER_SERVICE';
  share: string; paid: string;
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

const inputs: Record<string, { label: string; pattern: string; example: string }> = {
  MOBILE_MONEY: { label: 'Your mobile money number', pattern: '07[2389][0-9]{7}', example: '0781234567' },
  MOMO_CODE: { label: 'Your MoMo number', pattern: '07[89][0-9]{7}', example: '0781234567' },
  CARD: { label: 'Test card number (not a real card)', pattern: '4111111111111111', example: '4111111111111111' },
  BANK: { label: 'Test account number', pattern: '[0-9]{8,16}', example: '12345678' },
};

function Bills() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('visit');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Row[]>('/portal/invoices').then(setRows).catch((e: Error) => setError(e.message));
  }, [version]);

  const invoices = new Map(rows.map((r) => [r.invoiceId, r.status]));
  const unpaid = [...invoices.values()].filter((s) => s !== 'PAID').length;


const [paying, setPaying] = useState<Row | null>(null);
const [method, setMethod] = useState('MOBILE_MONEY');
const [message, setMessage] = useState('');
const due = (r: Row) => Number(r.share) - Number(r.paid);

async function pay(e: React.FormEvent) {
  e.preventDefault();
  try {
    const p = await api<{ reference: string; amount: number }>(`/gateway/invoice/${paying!.invoiceId}`,
      { method: 'POST', body: JSON.stringify({ method }) });
    await api(`/gateway/demo/${p.reference}`, { method: 'POST' });
    setMessage(`Demo payment of ${rwf(String(p.amount))} successful. Reference ${p.reference}.`);
    setVersion((v) => v + 1);
  } catch (err) {
    setMessage((err as Error).message);
  }
  setPaying(null);
}
const payColumn: Column<Row> = {
  header: 'Action',
  cell: (r) => rows.find((x) => x.invoiceId === r.invoiceId) === r && r.status !== 'PAID' && due(r) > 0 && (
    <Button onClick={() => setPaying(r)}>Pay</Button>),
};

  return (
    <>
      <PageTitle title="My bills" description="What you are paying for, and its status." />
      {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
      <div className="mb-6 grid max-w-md grid-cols-2 gap-4">
        <CountBox label="Invoices" count={invoices.size} />
        <CountBox label="Not fully paid" count={unpaid} />
      </div>
      {message && <p role="status" className="mb-3 font-semibold">{message}</p>}
{paying && (
  <Modal open title={`Pay ${rwf(String(due(paying)))}`} onClose={() => setPaying(null)}>
    <form onSubmit={pay} className="space-y-3">
  <SelectField label="Method" value={method} onChange={(e) => setMethod(e.target.value)}
    options={Object.keys(inputs).map((v) => ({ value: v, label: v.replace('_', ' ').toLowerCase() }))} />
  <TextField key={method} label={inputs[method].label} name="number" required
    pattern={inputs[method].pattern} placeholder={inputs[method].example} />
  <Button type="submit">Pay now</Button>
</form>
  </Modal>
)}
      <Table columns={[...columns, payColumn]} rows={rows} rowKey={(_, i) => i} empty="You have no bills." />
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