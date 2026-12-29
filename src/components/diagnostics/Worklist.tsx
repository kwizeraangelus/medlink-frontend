'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { TextAreaField } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';
import { Tabs } from '../ui/Tabs';
import { PageTitle, StatusText } from '../ui/Text';

type Order = {
  id: string; status: string; urgency: string; result: string | null; bodyRegion: string | null;
  reason: string | null; test: string; patient: string; patientNumber: string;
  allergies: string | null; doctor: string; unpaid: number | string;
};
const fields = {
  lab: ['Results', 'Interpretation'],
  imaging: ['Technique', 'Findings', 'Impression', 'Recommendations', 'Urgent findings told to'],
};

export function Worklist({ type }: { type: 'lab' | 'imaging' }) {
  const [rows, setRows] = useState<Order[]>([]);
  const [tab, setTab] = useState('REQUESTED');
  const [open, setOpen] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const load = () => api<Order[]>(`/diagnostics/${type}`).then(setRows)
      .catch((e: Error) => setError(e.message));
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [type, version]);

  async function send(id: string, action: string, body?: object) {
    setError('');
    try {
      await api(`/diagnostics/${type}/${id}/${action}`, { method: 'PATCH', body: body && JSON.stringify(body) });
      setOpen(null);
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = [...new FormData(e.currentTarget)]
      .filter(([, v]) => v !== '').map(([k, v]) => `${k}: ${v}`).join('\n');
    send(open!.id, 'complete', { result });
  }

  return (
    <>
      <PageTitle title={type === 'lab' ? 'Lab orders' : 'Imaging orders'} description="Urgent orders come first" />
      <div className="mb-4">
        <Tabs active={tab} onChange={setTab} tabs={[
          { id: 'REQUESTED', label: 'Waiting' }, { id: 'IN_PROGRESS', label: 'In progress' },
          { id: 'COMPLETED', label: 'Completed' }]} />
      </div>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <Table rows={rows.filter((r) => r.status === tab)} rowKey={(r) => r.id} empty="No orders." columns={[
        { header: 'Patient', cell: (r) => <><b>{r.patient}</b><div className="text-muted">{r.patientNumber}</div></> },
        { header: 'Test', cell: (r) => r.bodyRegion ? `${r.test}: ${r.bodyRegion}` : r.test },
        { header: 'Urgency', cell: (r) => r.urgency.toLowerCase() },
        { header: 'Reason', cell: (r) => r.reason ?? '-' },
        { header: 'Allergies', cell: (r) => r.allergies ?? 'Not recorded' },
        { header: 'Doctor', cell: (r) => r.doctor },
        { header: 'Action', cell: (r) => {
          if (r.status === 'COMPLETED') return <div className="whitespace-pre-line">{r.result}</div>;
          if (r.status === 'IN_PROGRESS') return <Button onClick={() => setOpen(r)}>Enter result</Button>;
          return Number(r.unpaid)
            ? <StatusText tone="danger">Not paid</StatusText>
            : <Button onClick={() => send(r.id, 'start')}>Start</Button>;
        } },
      ]} />

      {open && (
        <Modal open wide title={`${open.test}: ${open.patient}`} onClose={() => setOpen(null)}>
          {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
          <form onSubmit={save} className="space-y-3">
            {fields[type].map((label, i) => (
              <TextAreaField key={label} label={label} name={label}
                required={type === 'lab' ? i === 0 : i === 1 || i === 2} />))}
            <Button type="submit">Save and send to doctor</Button>
          </form>
        </Modal>
      )}
    </>
  );
}