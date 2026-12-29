'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { SelectField, TextAreaField } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';

type Option = { id: string; name: string };
type Referral = {
  id: string; status: string; department: string; doctor: string | null;
  reason: string; urgency: string; time: string;
};
type Props = { visitId: string; name: string; onClose: () => void };

export function ReferralModal({ visitId, name, onClose }: Props) {
  const [departments, setDepartments] = useState<Option[]>([]);
  const [doctors, setDoctors] = useState<Option[]>([]);
  const [departmentId, setDepartmentId] = useState('');
  const [list, setList] = useState<Referral[]>([]);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => { api<Option[]>('/departments').then(setDepartments).catch(() => {}); }, []);
  useEffect(() => {
    if (!departmentId) return;
    api<Option[]>(`/appointments/doctors?departmentId=${departmentId}`).then(setDoctors).catch(() => {});
  }, [departmentId]);
  useEffect(() => {
    api<Referral[]>(`/nursing/visit/${visitId}/referrals`).then(setList).catch((e: Error) => setError(e.message));
  }, [visitId, version]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const doctorId = Number(form.get('doctorId'));
    try {
      await api(`/nursing/visit/${visitId}/referral`, {
        method: 'POST',
        body: JSON.stringify({
          departmentId: Number(departmentId), ...(doctorId && { doctorId }),
          urgency: form.get('urgency'), reason: form.get('reason'),
        }),
      });
      setError('');
      setVersion((v) => v + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function cancel(id: string) {
    try {
      await api(`/nursing/referrals/${id}/cancel`, {
        method: 'PATCH', body: JSON.stringify({ reason: 'Cancelled by nurse' }),
      });
      setVersion((v) => v + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Modal open wide title={`Assign or refer: ${name}`} onClose={onClose}>
      <form onSubmit={submit} className="mb-4 grid gap-3 sm:grid-cols-3">
        <SelectField label="Department" required value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          options={departments.map((d) => ({ value: d.id, label: d.name }))} />
        <SelectField label="Doctor (optional)" name="doctorId"
          options={(departmentId ? doctors : []).map((d) => ({ value: d.id, label: d.name }))} />
        <SelectField label="Urgency" name="urgency" required
          options={['EMERGENCY', 'URGENT', 'ROUTINE'].map((v) => ({ value: v, label: v.toLowerCase() }))} />
        <div className="sm:col-span-3"><TextAreaField label="Referral reason" name="reason" required /></div>
        {error && <p role="alert" className="text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" className="sm:col-span-3">Send referral</Button>
      </form>
      <Table rows={list} rowKey={(r) => r.id} empty="No referrals yet." columns={[
        { header: 'Time', cell: (r) => r.time },
        { header: 'Department', cell: (r) => r.department },
        { header: 'Doctor', cell: (r) => r.doctor ?? 'Any doctor' },
        { header: 'Urgency', cell: (r) => r.urgency.toLowerCase() },
        { header: 'Reason', cell: (r) => r.reason },
        { header: 'Status', cell: (r) => r.status.replaceAll('_', ' ').toLowerCase() },
        { header: 'Action', cell: (r) => ['AWAITING_DOCTOR', 'ASSIGNED'].includes(r.status) && (
          <Button variant="secondary" onClick={() => cancel(r.id)}>Cancel</Button>) },
      ]} />
    </Modal>
  );
}