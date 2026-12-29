'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { SelectField, TextField } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';
import { StatusText } from '../ui/Text';

type R = Record<string, string | null>;
type Data = { allergies: string | null; items: R[]; history: R[] };
type Props = { visitId: string; name: string; onClose: () => void };
const words = (v: string | null) => v?.replace('_', ' ').toLowerCase();

export function MedicationModal({ visitId, name, onClose }: Props) {
  const [data, setData] = useState<Data | null>(null);
  const [item, setItem] = useState<R | null>(null);
  const [status, setStatus] = useState('GIVEN');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Data>(`/care/visit/${visitId}/medication`).then(setData).catch((e: Error) => setError(e.message));
  }, [visitId, version]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(e.currentTarget)].filter(([k, v]) => k !== 'checked' && v !== ''));
    try {
      await api(`/care/medication/${item!.id}`, { method: 'POST', body: JSON.stringify({ ...values, status }) });
      setItem(null);
      setError('');
      setVersion((v) => v + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Modal open wide title={`Medicines: ${name}`} onClose={onClose}>
      <p className="mb-3">Allergies: <StatusText tone="danger">{data?.allergies || 'Not recorded'}</StatusText></p>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}

      <Table rows={data?.items ?? []} rowKey={(r) => r.id!} empty="No prescription yet." columns={[
        { header: 'Medicine', cell: (r) => r.medicine },
        { header: 'Dose', cell: (r) => r.dose },
        { header: 'Route', cell: (r) => r.route },
        { header: 'Frequency', cell: (r) => r.frequency },
        { header: 'Pharmacy', cell: (r) => words(r.status) },
        { header: 'Action', cell: (r) => (
          <Button onClick={() => { setItem(r); setStatus('GIVEN'); setError(''); }}>Record</Button>) },
      ]} />

      {item && (
        <form key={item.id} onSubmit={submit} className="my-4 space-y-3">
          <p className="font-semibold">{item.medicine}</p>
          <SelectField label="Result" value={status} onChange={(e) => setStatus(e.target.value)}
            options={['GIVEN', 'REFUSED', 'NOT_GIVEN'].map((v) => ({ value: v, label: words(v)! }))} />
          {status === 'GIVEN' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Dose given" name="doseGiven" defaultValue={item.dose ?? ''} required />
              <TextField label="Route" name="route" defaultValue={item.route ?? ''} required />
            </div>
          ) : (
            <TextField label="Reason" name="reason" required />
          )}
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" name="checked" required />
            I checked the patient, medicine, dose, route and allergies
          </label>
          <Button type="submit">Save</Button>
        </form>
      )}

      <h3 className="mb-2 mt-4 font-semibold">History</h3>
      <Table rows={data?.history ?? []} rowKey={(r) => r.id!} empty="Nothing recorded." columns={[
        { header: 'Time', cell: (r) => r.time },
        { header: 'Medicine', cell: (r) => r.medicine },
        { header: 'Result', cell: (r) => words(r.status) },
        { header: 'Dose / reason', cell: (r) => r.dose ?? r.reason },
        { header: 'Nurse', cell: (r) => r.nurse },
      ]} />
    </Modal>
  );
}