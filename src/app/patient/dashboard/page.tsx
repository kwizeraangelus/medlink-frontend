'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProfileGate } from '@/components/ProfileGate';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';
import { rwf } from '@/lib/money';
import { Table } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';

type Me = Record<string, string | null>;
type Bill = { invoiceId: string; status: string; share: string; paid: string };
type Note = { id: string; message: string };
type Visit = {
  now: string; next: string;
  steps: { title: string; detail: string }[];
  medicines: { name: string; dose: string; frequency: string; duration: string; status: string }[];
};

const Box = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-lg border p-4">
    <h3 className="mb-2 text-sm font-semibold text-muted">{title}</h3>
    {children}
  </section>
);

const profileFields = [
  ['patient_number', 'Patient number'], ['dob', 'Date of birth'], ['phone', 'Phone'],
  ['blood_group', 'Blood group'], ['allergies', 'Allergies'], ['chronic_conditions', 'Chronic conditions'],
  ['emergency_contact', 'Emergency contact'], ['address', 'Address'],
];

function Dashboard() {
  const [me, setMe] = useState<Me | null>(null);
  const [visit, setVisit] = useState<Visit | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [profile, setProfile] = useState<'closed' | 'view' | 'edit'>('closed');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [tab, setTab] = useState('visit');

  useEffect(() => {
    const fail = (e: Error) => setError(e.message);
    const load = () => {
      api<Me>('/portal/me').then(setMe).catch(fail);
      api<{ visit: Visit | null }>('/portal/journey').then((d) => setVisit(d.visit)).catch(fail);
      api<Bill[]>('/portal/invoices').then(setBills).catch(fail);
      api<Note[]>('/portal/notifications').then(setNotes).catch(fail);
    };
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [version]);

  const balance = [...new Map(bills.map((b) => [b.invoiceId, b])).values()]
    .filter((b) => b.status !== 'PAID' && b.status !== 'CANCELLED')
    .reduce((sum, b) => sum + Math.max(Number(b.share) - Number(b.paid), 0), 0);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, v]) => v !== ''));
    try {
      await api('/portal/profile', { method: 'PATCH', body: JSON.stringify(values) });
      setError('');
      setProfile('view');
      setVersion((v) => v + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageTitle title="Dashboard" description={me?.full_name ?? ''} />
        <Button variant="secondary" onClick={() => setProfile('view')}>Profile</Button>
      </div>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}

      <div className="mb-6 space-y-1 border-b pb-4">
  <p>Where I am now: <b>{visit?.now ?? 'No visit yet'}</b></p>
  <p>What I must do: <b>{visit?.next ?? '-'}</b></p>
  {balance > 0 && (
    <p>To pay: <b>{rwf(String(balance))}</b> <Link href="/patient" className="ml-2 underline">Pay now</Link></p>)}
</div>

<div className="mb-4">
  <Tabs active={tab} onChange={setTab} tabs={[
    { id: 'visit', label: 'My visit' }, { id: 'medicines', label: 'Medicines' },
    { id: 'notes', label: 'Notifications' }]} />
</div>

{tab === 'visit' && (
  <Table rows={visit?.steps ?? []} rowKey={(_, i) => i} empty="Nothing yet." columns={[
    { header: 'Step', cell: (r) => r.title },
    { header: 'What was done', cell: (r) => r.detail },
  ]} />)}

{tab === 'medicines' && (
  <Table rows={visit?.medicines ?? []} rowKey={(_, i) => i} empty="No medicines." columns={[
    { header: 'Medicine', cell: (r) => r.name },
    { header: 'How to take', cell: (r) => `${r.dose}, ${r.frequency}, ${r.duration}` },
    { header: 'Pharmacy', cell: (r) => r.status.toLowerCase() },
  ]} />)}

{tab === 'notes' && (
  <Table rows={notes} rowKey={(r) => r.id} empty="No notifications." columns={[
    { header: 'Message', cell: (r) => r.message },
  ]} />)}

      <div className="grid gap-4 lg:grid-cols-2">
        <Box title="My visit so far">
          {!visit && <p className="text-muted">Nothing yet.</p>}
          <ol className="list-decimal space-y-1 pl-5">
            {visit?.steps.map((s, i) => <li key={i}><b>{s.title}:</b> {s.detail}</li>)}
          </ol>
        </Box>
        <div className="space-y-4">
          <Box title="My medicines">
            {!visit?.medicines.length && <p className="text-muted">None.</p>}
            {visit?.medicines.map((m, i) => (
              <p key={i}><b>{m.name}</b>: {m.dose}, {m.frequency}, {m.duration} ({m.status.toLowerCase()})</p>))}
          </Box>
          <Box title="Notifications">
            {!notes.length && <p className="text-muted">None.</p>}
            {notes.slice(0, 5).map((n) => <p key={n.id}>{n.message}</p>)}
          </Box>
        </div>
      </div>

      {profile !== 'closed' && me && (
        <Modal open title="My profile" onClose={() => setProfile('closed')}>
          {profile === 'view' ? (
            <>
              <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {profileFields.map(([key, label]) => (
                  <div key={key}><dt className="text-muted">{label}</dt><dd>{me[key] ?? '-'}</dd></div>))}
              </dl>
              <Button onClick={() => setProfile('edit')}>Edit</Button>
            </>
          ) : (
            <form onSubmit={save} className="space-y-3">
              <TextField label="Emergency contact" name="emergencyContact" defaultValue={me.emergency_contact ?? ''} required />
              <TextField label="Address" name="address" defaultValue={me.address ?? ''} required />
              <SelectField label="Blood group" name="bloodGroup" defaultValue={me.blood_group ?? ''}
                options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((v) => ({ value: v, label: v }))} />
              <TextField label="Chronic conditions" name="chronicConditions" defaultValue={me.chronic_conditions ?? ''} />
              <TextAreaField label="Allergies (write None if none)" name="allergies" defaultValue={me.allergies ?? ''} required />
              <Button type="submit">Save</Button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}

export default function Page() {
  return (
    <AppShell role="patient">
      <ProfileGate>
        <Dashboard />
      </ProfileGate>
    </AppShell>
  );
}