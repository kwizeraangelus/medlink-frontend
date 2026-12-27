'use client';

import { useEffect, useState } from 'react';
import { OpenVisitModal } from '@/components/patients/OpenVisitModal';
import { RegisterPatientModal, type Patient } from '@/components/patients/RegisterPatientModal';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Table, type Column } from '@/components/ui/Table';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';

export default function PatientsPage() {
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [registering, setRegistering] = useState(false);
  const [selected, setSelected] = useState<Patient | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      api<Patient[]>(`/patients?q=${encodeURIComponent(search.trim())}`)
        .then(setPatients)
        .catch((e: Error) => setError(e.message));
    }, 300); // wait until typing stops
    return () => clearTimeout(timer);
  }, [search, version]);


  async function accessCode(p: Patient) {
  setError('');
  setMessage('');
  try {
    const { code } = await api<{ code: string }>(`/activation/code/${p.id}`, { method: 'POST' });
    setMessage(`Code for ${p.fullName}: ${code} (valid 24 hours)`);
  } catch (e) {
    setError((e as Error).message);
  }
}

  const columns: Column<Patient>[] = [
    { header: 'Number', cell: (p) => p.patientNumber },
    { header: 'Name', cell: (p) => <b>{p.fullName}</b> },
    { header: 'Gender', cell: (p) => p.gender?.toLowerCase() },
    { header: 'Phone', cell: (p) => p.phone },
    { header: 'Action', cell: (p) => (
  <div className="flex gap-2">
    <Button onClick={() => { setMessage(''); setSelected(p); }}>Open visit</Button>
    <Button variant="secondary" onClick={() => accessCode(p)}>Access code</Button>
  </div>) },
  ];

  return (
    <>
      <PageTitle title="Patients" description="Search first. Register only if the patient is not found." />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-md">
          <TextField label="Search" type="search" placeholder="Name, phone or patient number"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button onClick={() => setRegistering(true)}>Register patient</Button>
      </div>
      {message && <p role="status" className="mb-4 font-semibold text-success">{message}</p>}
      {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
      <Table columns={columns} rows={patients} rowKey={(p) => p.id}
        empty="Not found. Use Register patient." />

      {registering && (
        <RegisterPatientModal onClose={() => setRegistering(false)}
          onSaved={(p) => { setRegistering(false); setSelected(p); setVersion((v) => v + 1); }} />
      )}
      {selected && (
        <OpenVisitModal patient={selected} onClose={() => setSelected(null)}
          onOpened={(m) => { setSelected(null); setMessage(m); }} />
      )}
    </>
  );
}