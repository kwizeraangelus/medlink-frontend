'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import type { Appointment } from '@/components/appointments/ScheduleModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { Table } from '@/components/ui/Table';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';

type Option = { id: string; name: string; department?: string };

function Appointments() {
  const [departments, setDepartments] = useState<Option[]>([]);
  const [departmentId, setDepartmentId] = useState('');
  const [doctors, setDoctors] = useState<Option[]>([]);
  const [mine, setMine] = useState<Appointment[]>([]);
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => { api<Option[]>('/departments').then(setDepartments).catch(() => {}); }, []);
  useEffect(() => { api<Appointment[]>('/appointments/mine').then(setMine).catch(() => {}); }, [version]);
  useEffect(() => {
    if (!departmentId) return;
    api<Option[]>(`/appointments/doctors?departmentId=${departmentId}`).then(setDoctors).catch(() => {});
  }, [departmentId]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries([...new FormData(form)].filter(([, x]) => x !== ''));
    try {
      await api('/appointments/request', {
        method: 'POST',
        body: JSON.stringify({
          ...v, departmentId: Number(departmentId),
          ...(v.doctorId && { doctorId: Number(v.doctorId) }),
        }),
      });
      form.reset();
      setDepartmentId('');
      setMessage('Request sent. Reception will confirm the time.');
      setVersion((n) => n + 1);
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  return (
    <>
      <PageTitle title="Appointments" description="Choose the service you need." />
      <Card title="Request an appointment" className="mb-6 max-w-xl">
        <form onSubmit={submit} className="space-y-4">
          <SelectField label="Department / service" required value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            options={departments.map((d) => ({ value: d.id, label: d.name }))} />
          <SelectField label="Doctor (optional)" name="doctorId"
            options={(departmentId ? doctors : []).map((d) => ({ value: d.id, label: `${d.name}, ${d.department}` }))} />
          <TextAreaField label="Reason or problem" name="reason" required />
          <TextField label="Preferred date" name="date" type="date" required />
          <TextField label="Preferred time (optional)" name="time" type="time" />
          {message && <p role="status" className="font-semibold">{message}</p>}
          <Button type="submit">Send request</Button>
        </form>
      </Card>
      <Table rows={mine} rowKey={(a) => a.id} empty="No appointments yet." columns={[
        { header: 'Department', cell: (a) => a.department ?? '-' },
        { header: 'Doctor', cell: (a) => a.doctor ?? 'Any doctor' },
        { header: 'Reason', cell: (a) => a.reason },
        { header: 'Status', cell: (a) => a.status.toLowerCase() },
        { header: 'Time', cell: (a) => a.scheduledAt ?? `${a.preferredDate} (wanted)` },
      ]} />
    </>
  );
}

export default function Page() {
  return <AppShell role="patient"><Appointments /></AppShell>;
}