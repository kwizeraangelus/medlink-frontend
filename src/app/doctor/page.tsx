'use client';

import { useEffect, useState } from 'react';
import { RecordModal } from '@/components/doctor/RecordModal';
import { SummaryModal } from '@/components/nurse/SummaryModal';
import { Button } from '@/components/ui/Button';
import { CountBox } from '@/components/ui/CountBox';
import { Table } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { PageTitle, StatusText } from '@/components/ui/Text';
import { api } from '@/lib/api';
import { ConsultationModal } from '@/components/doctor/ConsultationModal';
import { OrdersModal } from '@/components/doctor/OrdersModal';

type Row = {
  id: string; status: string; name: string; patientNumber: string; age: number;
  allergies: string | null; urgency: string | null; referral: string | null;
  finished: number | string; results: number | string;
};
type Data = { department: string | null; duty: string; rows: Row[] };

export default function DoctorPage() {
  const [data, setData] = useState<Data>({ department: null, duty: 'OFF', rows: [] });
  const [tab, setTab] = useState('waiting');
  const [record, setRecord] = useState<Row | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  const [consulting, setConsulting] = useState<Row | null>(null);
  const [ordering, setOrdering] = useState<Row | null>(null);

  useEffect(() => {
    const load = () => api<Data>('/dashboard/doctor').then(setData).catch((e: Error) => setError(e.message));
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [version]);

  async function setDuty(status: string) {
    try {
      await api('/staff/me/status', { method: 'PATCH', body: JSON.stringify({ status }) });
      refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const groups: Record<string, Row[]> = {
    waiting: data.rows.filter((r) => r.status === 'WAITING_DOCTOR'),
    active: data.rows.filter((r) => r.status !== 'WAITING_DOCTOR' && !Number(r.finished)),
    finished: data.rows.filter((r) => Number(r.finished)),
  };

  return (
    <>
      <PageTitle title="Doctor" description={`Department: ${data.department ?? 'Not assigned'}`} />
      <div className="mb-4">
        <Tabs active={data.duty} onChange={setDuty} tabs={[
          { id: 'AVAILABLE', label: 'Available' }, { id: 'ON_BREAK', label: 'On break' },
          { id: 'OFF', label: 'Off' }]} />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <CountBox label="Waiting" count={groups.waiting.length} />
        <CountBox label="In progress" count={groups.active.length} />
        <CountBox label="Finished, not closed" count={groups.finished.length} />
      </div>
      <div className="mb-4">
        <Tabs active={tab} onChange={setTab} tabs={[
          { id: 'waiting', label: 'Waiting' }, { id: 'active', label: 'In progress' },
          { id: 'finished', label: 'Finished' }]} />
      </div>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <Table rows={groups[tab]} rowKey={(r) => r.id} empty="No patients." columns={[
        { header: 'Patient', cell: (r) => <><b>{r.name}</b><div className="text-muted">{r.patientNumber}, {r.age} years</div></> },
        { header: 'Urgency', cell: (r) => (
          <StatusText tone={r.urgency === 'EMERGENCY' || r.urgency === 'URGENT' ? 'danger' : 'normal'}>
            {r.urgency?.toLowerCase() ?? '-'}
          </StatusText>) },
        { header: 'Allergies', cell: (r) => r.allergies ?? 'Not recorded' },
        { header: 'Referral reason', cell: (r) => r.referral ?? '-' },
        { header: 'Results', cell: (r) => Number(r.results) ? <StatusText tone="success">Ready</StatusText> : '-' },
        { header: 'Action', cell: (r) => (
          <div className="flex gap-2">
            <Button onClick={() => setRecord(r)}>Open</Button>
            <Button variant="secondary" onClick={() => setHistory(r.id)}>History</Button>
            {r.status !== 'WAITING_DOCTOR' && !Number(r.finished) && (
  <Button onClick={() => setConsulting(r)}>Consult</Button>)}
  {r.status !== 'WAITING_DOCTOR' && (
  <Button variant="secondary" onClick={() => setOrdering(r)}>Tests</Button>)}
          </div>) },
          
      ]} />

      {record && (
        <RecordModal visitId={record.id} canStart={record.status === 'WAITING_DOCTOR'}
          onClose={() => setRecord(null)}
          onStarted={() => { setRecord(null); setTab('active'); refresh(); }} />
      )}
      {history && <SummaryModal visitId={history} onClose={() => setHistory(null)} />}
        {consulting && (
  <ConsultationModal visitId={consulting.id} name={consulting.name} onClose={() => setConsulting(null)}
    onDone={() => { setConsulting(null); setTab('finished'); refresh(); }} />
)}

{ordering && (
  <OrdersModal visitId={ordering.id} name={ordering.name}
    onClose={() => { setOrdering(null); refresh(); }} />
)}
    </>
  );
}