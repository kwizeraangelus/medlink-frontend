'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { TextAreaField, TextField } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';
import { Tabs } from '../ui/Tabs';

type R = Record<string, string | null>;
type Props = { visitId: string; name: string; onClose: () => void };

// Adult ranges for highlighting only; children differ
const flag = (value: string | null, low: number, high: number) => (
  <span className={Number(value) < low || Number(value) > high ? 'font-semibold text-danger' : ''}>{value}</span>
);
const inputs = [
  ['temperature', 'Temperature °C', '0.1'], ['systolic', 'Systolic (upper)', '1'],
  ['diastolic', 'Diastolic (lower)', '1'], ['pulse', 'Pulse', '1'],
  ['respiratoryRate', 'Breaths per minute', '1'], ['oxygenSaturation', 'Oxygen %', '1'],
];

export function CareModal({ visitId, name, onClose }: Props) {
  const [tab, setTab] = useState('vitals');
  const [rows, setRows] = useState<R[]>([]);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<R[]>(`/care/visit/${visitId}/${tab === 'vitals' ? 'vitals' : 'handovers'}`)
      .then(setRows).catch((e: Error) => setError(e.message));
  }, [visitId, tab, version]);

  async function send(path: string, method: string, body?: object) {
    setError('');
    try {
      await api(path, { method, body: body && JSON.stringify(body) });
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const entries = [...new FormData(form)].filter(([, v]) => v !== '')
      .map(([k, v]) => [k, k === 'note' || k === 'summary' ? v : Number(v)]);
    const path = `/care/visit/${visitId}/${tab === 'vitals' ? 'vitals' : 'handover'}`;
    if (await send(path, 'POST', Object.fromEntries(entries))) form.reset();
  }

  return (
    <Modal open wide title={`Care: ${name}`} onClose={onClose}>
      <div className="mb-4">
        <Tabs active={tab} onChange={(t) => { setRows([]); setTab(t); }}
          tabs={[{ id: 'vitals', label: 'Vital signs' }, { id: 'handover', label: 'Shift handover' }]} />
      </div>

      <form key={tab} onSubmit={submit} className="mb-4 grid gap-3 sm:grid-cols-3">
        {tab === 'vitals' ? (
          <>
            {inputs.map(([key, label, step]) => (
              <TextField key={key} label={label} name={key} type="number" step={step} required />))}
            <div className="sm:col-span-3"><TextField label="Note" name="note" /></div>
          </>
        ) : (
          <div className="sm:col-span-3">
            <TextAreaField label="Condition, care given and what the next nurse must do" name="summary" required />
          </div>
        )}
        {error && <p role="alert" className="text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" className="sm:col-span-3">Save</Button>
      </form>

      <Table rows={rows} rowKey={(r) => r.id!} empty="Nothing recorded yet." columns={tab === 'vitals' ? [
        { header: 'Time', cell: (r) => r.time },
        { header: 'Temp', cell: (r) => flag(r.temperature, 36, 37.9) },
        { header: 'Systolic', cell: (r) => flag(r.systolic, 90, 139) },
        { header: 'Diastolic', cell: (r) => flag(r.diastolic, 60, 89) },
        { header: 'Pulse', cell: (r) => flag(r.pulse, 60, 100) },
        { header: 'Breaths', cell: (r) => flag(r.breaths, 12, 20) },
        { header: 'Oxygen', cell: (r) => flag(r.oxygen, 94, 100) },
        { header: 'Nurse', cell: (r) => r.nurse },
      ] : [
        { header: 'Time', cell: (r) => r.time },
        { header: 'From', cell: (r) => r.fromNurse },
        { header: 'Handover', cell: (r) => r.summary },
        { header: 'Received by', cell: (r) => r.receivedBy ?? (
          <Button variant="secondary" onClick={() => send(`/care/handovers/${r.id}/receive`, 'PATCH')}>
            Receive
          </Button>) },
      ]} />
    </Modal>
  );
}