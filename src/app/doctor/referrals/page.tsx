'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField } from '@/components/ui/Field';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';

type Option = { id: string; name: string };
type Patient = Option & { finished: number | string };

export default function ReferralsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [departments, setDepartments] = useState<Option[]>([]);
  const [doctors, setDoctors] = useState<Option[]>([]);
  const [departmentId, setDepartmentId] = useState('');
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<{ rows: Patient[] }>('/dashboard/doctor')
      .then((d) => setPatients(d.rows.filter((r) => Number(r.finished))))
      .catch((e: Error) => setMessage(e.message));
  }, [version]);
  useEffect(() => {
    api<Option[]>('/departments').then(setDepartments).catch((e: Error) => setMessage(e.message));
  }, []);
  useEffect(() => {
    if (!departmentId) return;
    api<Option[]>(`/appointments/doctors?departmentId=${departmentId}`).then(setDoctors)
      .catch((e: Error) => setMessage(e.message));
  }, [departmentId]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const doctorId = Number(data.get('doctorId'));
    try {
      await api(`/doctor-referrals/visit/${data.get('visitId')}`, {
        method: 'POST',
        body: JSON.stringify({
          departmentId: Number(departmentId), ...(doctorId && { doctorId }),
          urgency: data.get('urgency'), reason: data.get('reason'),
        }),
      });
      form.reset();
      setDepartmentId('');
      setMessage('Referral sent.');
      setVersion((v) => v + 1);
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  return (
    <>
      <PageTitle title="Referrals" description="Patients with a finalized consultation" />
      {message && <p role="status" className="mb-3 font-semibold">{message}</p>}
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <SelectField label="Patient" name="visitId" required
          options={patients.map((p) => ({ value: p.id, label: p.name }))} />
        <SelectField label="Urgency" name="urgency" required
          options={['ROUTINE', 'URGENT', 'EMERGENCY'].map((v) => ({ value: v, label: v.toLowerCase() }))} />
        <SelectField label="Department" required value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          options={departments.map((d) => ({ value: d.id, label: d.name }))} />
        <SelectField label="Doctor (optional)" name="doctorId"
          options={(departmentId ? doctors : []).map((d) => ({ value: d.id, label: d.name }))} />
        <div className="sm:col-span-2"><TextAreaField label="Referral reason" name="reason" required /></div>
        <Button type="submit" className="sm:col-span-2">Send referral</Button>
      </form>
    </>
  );
}