'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Table } from '@/components/ui/Table';
import { PageTitle, StatusText } from '@/components/ui/Text';
import { api } from '@/lib/api';

type Patient = { id: string; name: string; status: string; allergies: string | null };
type Medicine = { id: string; name: string; strength: string };
type Item = {
  id: string; medicine: string; dose: string; route: string;
  frequency: string; duration: string; quantity: number; status: string;
};
const fields = [['dose', 'Dose'], ['route', 'Route'], ['frequency', 'Frequency'], ['duration', 'Duration']];

export default function PrescriptionsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [visitId, setVisitId] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const patient = patients.find((p) => String(p.id) === visitId);

  useEffect(() => {
    api<{ rows: Patient[] }>('/dashboard/doctor')
      .then((d) => setPatients(d.rows.filter((r) => r.status !== 'WAITING_DOCTOR')))
      .catch((e: Error) => setError(e.message));
    api<Medicine[]>('/doctor-prescriptions/medicines').then(setMedicines)
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!visitId) return;
    api<Item[]>(`/doctor-prescriptions/visit/${visitId}`).then(setItems)
      .catch((e: Error) => setError(e.message));
  }, [visitId, version]);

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
    const values = Object.fromEntries(
      [...new FormData(form)].filter(([k, v]) => k !== 'checked' && v !== ''));
    const ok = await send(`/doctor-prescriptions/visit/${visitId}`, 'POST',
      { ...values, medicineId: Number(values.medicineId), quantity: Number(values.quantity) });
    if (ok) form.reset();
  }

  return (
    <>
      <PageTitle title="Prescriptions" description="Choose a patient in your care" />
      <div className="mb-4">
        <SelectField label="Patient" value={visitId}
          onChange={(e) => { setVisitId(e.target.value); setItems([]); setError(''); }}
          options={patients.map((p) => ({ value: p.id, label: p.name }))} />
      </div>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}

      {patient && (
        <>
          <p className="mb-3">Allergies: <StatusText tone="danger">{patient.allergies || 'Not recorded'}</StatusText></p>
          <form key={visitId} onSubmit={submit} className="mb-4 grid gap-3 sm:grid-cols-3">
            <SelectField label="Medicine" name="medicineId" required
              options={medicines.map((m) => ({ value: m.id, label: `${m.name} ${m.strength}` }))} />
            {fields.map(([key, label]) => <TextField key={key} label={label} name={key} required />)}
            <TextField label="Quantity" name="quantity" type="number" min={1} max={1000} required />
            <div className="sm:col-span-3"><TextField label="Instructions" name="instructions" /></div>
            <label className="flex items-center gap-2 font-medium sm:col-span-3">
              <input type="checkbox" name="checked" required />
              I checked this medicine against the allergies
            </label>
            <Button type="submit" className="sm:col-span-3">Send to pharmacy</Button>
          </form>

          <Table rows={items} rowKey={(r) => r.id} empty="Nothing prescribed yet." columns={[
            { header: 'Medicine', cell: (r) => r.medicine },
            { header: 'Dose', cell: (r) => `${r.dose}, ${r.route}` },
            { header: 'How often', cell: (r) => `${r.frequency}, ${r.duration}` },
            { header: 'Quantity', cell: (r) => r.quantity },
            { header: 'Status', cell: (r) => r.status.toLowerCase() },
            { header: 'Action', cell: (r) => r.status === 'SENT' && (
              <Button variant="secondary" onClick={() => send(`/doctor-prescriptions/items/${r.id}/cancel`, 'PATCH')}>
                Cancel
              </Button>) },
          ]} />
        </>
      )}
    </>
  );
}