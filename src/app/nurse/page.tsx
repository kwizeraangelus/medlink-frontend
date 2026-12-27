'use client';

import { useEffect, useState } from 'react';
import { ActivityModal, TriageModal } from '@/components/nurse/NurseForms';
import { Button } from '@/components/ui/Button';
import { CountBox } from '@/components/ui/CountBox';
import { Table } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { PageTitle, StatusText } from '@/components/ui/Text';
import { api } from '@/lib/api';

type Row = {
  id: string; name: string; patientNumber: string; age: number; gender: string; status: string;
  allergies: string | null; department: string | null; minutes: number; emergency: number | string;
};

export default function NursePage() {
  const [data, setData] = useState<{ department: string | null; rows: Row[] }>({ department: null, rows: [] });
  const [tab, setTab] = useState('triage');
  const [open, setOpen] = useState<{ row: Row; form: 'triage' | 'activity' } | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const load = () => api<typeof data>('/dashboard/nurse').then(setData).catch((e: Error) => setError(e.message));
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [version]);

  const triage = data.rows.filter((r) => r.status === 'WAITING_TRIAGE');
  const mine = data.rows.filter((r) => r.status !== 'WAITING_TRIAGE');

  return (
    <>
      <PageTitle title="Nurse" description={`Department: ${data.department ?? 'Not assigned'}`} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <CountBox label="Waiting triage" count={triage.length} />
        <CountBox label="In my department" count={mine.length} />
        <CountBox label="Emergencies" count={data.rows.filter((r) => Number(r.emergency)).length} />
      </div>
      <div className="mb-4">
        <Tabs active={tab} onChange={setTab}
          tabs={[{ id: 'triage', label: 'Triage queue' }, { id: 'mine', label: 'My department' }]} />
      </div>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <Table rows={tab === 'triage' ? triage : mine} rowKey={(r) => r.id} empty="No patients." columns={[
        { header: 'Patient', cell: (r) => <><b>{r.name}</b><div className="text-muted">{r.patientNumber}</div></> },
        { header: 'Age / gender', cell: (r) => `${r.age} / ${r.gender.toLowerCase()}` },
        { header: 'Allergies', cell: (r) => r.allergies ? <StatusText tone="danger">{r.allergies}</StatusText> : 'Not recorded' },
        { header: 'Emergency', cell: (r) => Number(r.emergency) ? <StatusText tone="danger">Yes</StatusText> : 'No' },
        { header: 'Status', cell: (r) => r.status.replaceAll('_', ' ').toLowerCase() },
        { header: 'Since arrival', cell: (r) => `${r.minutes} min` },
        { header: 'Action', cell: (r) => (
          <Button onClick={() => setOpen({ row: r, form: r.status === 'WAITING_TRIAGE' ? 'triage' : 'activity' })}>
            {r.status === 'WAITING_TRIAGE' ? 'Triage' : 'Record activity'}
          </Button>) },
      ]} />

      {open?.form === 'triage' && (
        <TriageModal visitId={open.row.id} name={open.row.name} onClose={() => setOpen(null)}
          onSaved={() => { setOpen(null); setVersion((v) => v + 1); }} />
      )}
      {open?.form === 'activity' && (
        <ActivityModal visitId={open.row.id} name={open.row.name} onClose={() => setOpen(null)} />
      )}
    </>
  );
}