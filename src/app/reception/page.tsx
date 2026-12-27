'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CountBox } from '@/components/ui/CountBox';
import { TextField } from '@/components/ui/Field';
import { Table, type Column } from '@/components/ui/Table';
import { PageTitle, StatusText } from '@/components/ui/Text';
import { StaffOnDuty } from '@/components/StaffOnDuty';
import { Tabs } from '@/components/ui/Tabs';
import { PatientOverview } from '@/components/patients/PatientOverview';
import { api } from '@/lib/api';
import { rwf } from '@/lib/money';

type Row = {
  id: string; patientId: string; visitNumber: string; visitType: string; status: string;
  name: string; patientNumber: string; phone: string; department: string | null;
  insurer: string | null; percent: string; emergency: number | string; services: string | null;
  total: string | null; patientShare: string | null; paid: string | null; balance: string | null;
  openedAt: string; closedAt: string | null; currentStep: string;
};
type Data = { counts: Record<string, string | null>; rows: Row[] };

const money = (v: string | null) => (v === null ? '-' : rwf(v));
const words = (v: string) => v.replaceAll('_', ' ').toLowerCase();

const boxes = [
  ['patients', 'Patients today'], ['visits', 'Visits today'], ['closed', 'Closed today'],
  ['openNow', 'Open now'], ['waitingTriage', 'Waiting triage'], ['emergencies', 'Emergencies today'],
];

export default function ReceptionHome() {
  const [data, setData] = useState<Data | null>(null);
  const [date, setDate] = useState('');
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('visits');
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState<string | null>(null);

  useEffect(() => {
    api<Data>(`/dashboard/reception${date ? `?date=${date}` : ''}`)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [date, version]);

  useEffect(() => {
  const timer = setInterval(() => setVersion((v) => v + 1), 20000);
  return () => clearInterval(timer);
}, []);

  async function close(id: string) {
    setError('');
    try {
      await api(`/visits/${id}/close`, { method: 'POST' });
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // Lower number = higher in the table
function rank(r: Row) {
  if (r.status === 'CLOSED') return 3;
  if (!r.status.startsWith('WAITING')) return 2; // being treated
  return Number(r.emergency) ? 0 : 1;            // waiting, emergency first
}

  const columns: Column<Row>[] = [
    { header: 'Patient', cell: (r) => (
  <>
    <button className="font-semibold underline" onClick={() => setViewing(r.patientId)}>{r.name}</button>
    <div className="text-muted">{r.patientNumber} · {r.phone}</div>
  </>) },
    { header: 'Visit', cell: (r) => (
      <>{r.visitNumber}<div className="text-muted">{r.visitType} · {r.department ?? 'No department'}</div></>) },
    { header: 'Status', cell: (r) => (
      <StatusText tone={r.status === 'CLOSED' ? 'success' : 'normal'}>{words(r.status)}</StatusText>) },
      { header: 'Where now', cell: (r) => <b>{r.currentStep}</b> },
    { header: 'Emergency', cell: (r) => (
      Number(r.emergency) ? <StatusText tone="danger">Yes</StatusText> : 'No') },
    { header: 'Insurance', cell: (r) => (r.insurer ? `${r.insurer} (pays ${Number(r.percent)}%)` : 'Self-pay') },
    { header: 'Services', cell: (r) => r.services ?? '-' },
    { header: 'Total', align: 'right', cell: (r) => money(r.total) },
    { header: 'Patient share', align: 'right', cell: (r) => money(r.patientShare) },
    { header: 'Paid', align: 'right', cell: (r) => money(r.paid) },
    { header: 'Balance', align: 'right', cell: (r) => (
      <StatusText tone={Number(r.balance) > 0 ? 'danger' : 'success'}>{money(r.balance)}</StatusText>) },
    { header: 'Opened', cell: (r) => r.openedAt },
    { header: 'Closed', cell: (r) => r.closedAt ?? '-' },
    { header: 'Action', cell: (r) => r.status !== 'CLOSED' && (
      <Button variant="secondary" onClick={() => close(r.id)}>Close</Button>) },
  ];
  const rows = (data?.rows ?? [])
  .filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()))
  .sort((a, b) => rank(a) - rank(b) || Number(a.id) - Number(b.id));

  return (
    <>
      <PageTitle title="Reception" description="Today's patients and visits." />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {boxes.map(([key, label]) => (
          <CountBox key={key} label={label} count={Number(data?.counts[key] ?? 0)} />
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
  <Tabs
    tabs={[
      { id: 'visits', label: 'Patient Visits' },
      { id: 'staff', label: 'Staff on Duty' },
    ]}
    active={tab}
    onChange={setTab}
  />

  {tab === 'visits' && (
    <div className="flex flex-wrap gap-3">
      <div className="w-64">
        <TextField
          label="Search patient"
          type="search"
          placeholder="Patient name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="w-48">
        <TextField
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
    </div>
  )}
</div>

{error && <p role="alert" className="mb-4 text-danger">{error}</p>}

{tab === 'visits' ? (
  <Table columns={columns} rows={rows} rowKey={(r) => r.id}
  empty={search ? 'No patient with that name.' : 'No visits for this day.'} />
) : (
  <StaffOnDuty />
)}
{viewing && <PatientOverview id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}