'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { SelectField, TextAreaField, TextField } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';

type Props = { visitId: string; name: string; onClose: () => void; onSaved: () => void };
const opts = (...v: string[]) => v.map((x) => ({ value: x, label: x.replace('_', ' ').toLowerCase() }));
const values = (form: HTMLFormElement) =>
  Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== '')) as Record<string, string>;

export function TriageModal({ visitId, name, onClose, onSaved }: Props) {
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api<typeof departments>('/departments').then(setDepartments).catch(() => {}); }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v: Record<string, string | number> = values(e.currentTarget);
    for (const key of ['temperature', 'systolic', 'diastolic', 'pulse', 'respiratoryRate',
      'oxygenSaturation', 'weightKg', 'departmentId', 'oxygenSaturation', 'departmentId', 'heightCm', 'painScore']) {
      if (v[key] !== undefined) v[key] = Number(v[key]);
    }
    try {
      await api(`/triage/visit/${visitId}`, { method: 'POST', body: JSON.stringify(v) });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const num = (label: string, key: string, step = '1', required = true) => (
    <TextField label={label} name={key} type="number" step={step} required={required} />
  );

  return (
    <Modal open wide title={`Triage: ${name}`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
        {num('Temperature °C', 'temperature', '0.1')}
        {num('Systolic', 'systolic')}
        {num('Diastolic', 'diastolic')}
        {num('Pulse', 'pulse')}
        {num('Breaths per minute', 'respiratoryRate')}
        {num('Oxygen %', 'oxygenSaturation')}
        {num('Weight kg', 'weightKg', '0.1', false)}
        
        <SelectField label="Urgency" name="urgency" required options={opts('EMERGENCY', 'URGENT', 'ROUTINE')} />
        <SelectField label="Send to department" name="departmentId"
          options={departments.map((d) => ({ value: d.id, label: d.name }))} />

          {num('Height cm', 'heightCm', '0.1', false)}
<TextField label="Pain score (0 to 10)" name="painScore" type="number" min={0} max={10} />
<div className="sm:col-span-3"><TextAreaField label="Allergies (write None if none)" name="allergies" required /></div>
<div className="sm:col-span-3">
  <TextAreaField label="Past illnesses or operations (write None if none)" name="medicalHistory"
    placeholder="e.g. Diabetes since 2019, appendix operation in 2021" />
</div>
<div className="sm:col-span-3">
  <TextAreaField label="Medicines the patient takes now (write None if none)" name="currentMedication"
    placeholder="e.g. Metformin 500 mg, twice a day" />
</div>
<div className="sm:col-span-3"><TextAreaField label="Nursing assessment" name="assessment" required /></div>
        <div className="sm:col-span-3"><TextAreaField label="Symptoms" name="symptoms" required /></div>
        <div className="sm:col-span-3"><TextAreaField label="Nurse comment" name="comment" required /></div>
        {error && <p role="alert" className="text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" className="sm:col-span-3">Save and send to doctor</Button>
      </form>
    </Modal>
  );
}

type Activity = { id: string; type: string; description: string; dose: string | null; nurse: string; time: string };

export function ActivityModal({ visitId, name, onClose }: Omit<Props, 'onSaved'>) {
  const [list, setList] = useState<Activity[]>([]);
  const [type, setType] = useState('OBSERVATION');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    api<Activity[]>(`/nursing/visit/${visitId}`).then(setList).catch((e: Error) => setError(e.message));
  }, [visitId, version]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await api(`/nursing/visit/${visitId}`, { method: 'POST', body: JSON.stringify({ ...values(form), type }) });
      form.reset();
      setError('');
      setVersion((v) => v + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Modal open wide title={`Nursing record: ${name}`} onClose={onClose}>
      <form onSubmit={submit} className="mb-4 space-y-3">
        <SelectField label="Activity" value={type} onChange={(e) => setType(e.target.value)}
         options={opts('OBSERVATION', 'MEDICATION', 'PROCEDURE', 'PREPARATION', 'ASSISTANCE', 'EDUCATION', 'FOLLOW_UP', 'OTHER')} />
        {type === 'MEDICATION' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Dose given" name="doseGiven" required />
            <TextField label="Route" name="route" required />
          </div>
        )}
        <TextAreaField label="What did you do?" name="description" required />
        {error && <p role="alert" className="text-danger">{error}</p>}
        <Button type="submit">Save activity</Button>
      </form>
      <Table rows={list} rowKey={(a) => a.id} empty="No activity yet." columns={[
        { header: 'Time', cell: (a) => a.time },
        { header: 'Activity', cell: (a) => a.type.replace('_', ' ').toLowerCase() },
        { header: 'Details', cell: (a) => `${a.description} ${a.dose ?? ''}` },
        { header: 'Nurse', cell: (a) => a.nurse },
      ]} />
    </Modal>
  );
}