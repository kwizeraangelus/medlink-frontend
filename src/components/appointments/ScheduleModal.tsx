'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { SelectField, TextField } from '../ui/Field';
import { Modal } from '../ui/Modal';

export type Appointment = {
  id: string;
  status: string;
  reason: string;
  patient: string;
  phone: string;
  doctorId: string | null;
  doctor: string | null;
  department: string | null;
  departmentId: string | null;
  preferredDate: string;
  preferredTime: string | null;
  scheduledAt: string | null;
  cancelReason: string | null;
};
type Option = { id: string; name?: string; fullName?: string; patientNumber?: string };
type Props = { appointment: Appointment | null; onClose: () => void; onDone: () => void };

/** appointment = null means a new appointment */
export function ScheduleModal({ appointment, onClose, onDone }: Props) {
  const [doctors, setDoctors] = useState<Option[]>([]);
  const [patients, setPatients] = useState<Option[]>([]);
  const [search, setSearch] = useState('');
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState(appointment?.doctorId ?? '');
  const [date, setDate] = useState(appointment?.preferredDate ?? '');
  const [slots, setSlots] = useState<string[]>([]);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [departments, setDepartments] = useState<Option[]>([]);
const [departmentId, setDepartmentId] = useState(appointment?.departmentId ?? '');

  useEffect(() => {
  api<Option[]>('/departments').then(setDepartments).catch((e: Error) => setError(e.message));
}, []);

useEffect(() => {
  api<(Option & { department?: string })[]>(`/appointments/doctors?departmentId=${departmentId}`)
    .then((list) => setDoctors(list.map((d) => ({ ...d, name: `${d.name}, ${d.department ?? 'No department'}` }))))
    .catch((e: Error) => setError(e.message));
}, [departmentId]);

  useEffect(() => {
    if (!doctorId || !date) return;
    api<string[]>(`/appointments/slots?doctorId=${doctorId}&date=${date}`)
      .then((s) => { setSlots(s); setTime(''); })
      .catch((e: Error) => setError(e.message));
  }, [doctorId, date]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const when = { doctorId: Number(doctorId), date, time };
    try {
      await api(appointment ? `/appointments/${appointment.id}/confirm` : '/appointments', {
        method: appointment ? 'PATCH' : 'POST',
        body: JSON.stringify(appointment ? when : { ...when, patientId: Number(patientId), reason }),
      });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Modal open title={appointment ? 'Confirm appointment' : 'New appointment'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {appointment ? (
          <p><b>{appointment.patient}</b>: {appointment.reason}. Wanted {appointment.preferredDate} {appointment.preferredTime}</p>
        ) : (
          <>
            <TextField label="Search patient" value={search} onChange={(e) => setSearch(e.target.value)} />
            <SelectField label="Patient" required value={patientId} onChange={(e) => setPatientId(e.target.value)}
              options={patients.map((p) => ({ value: p.id, label: `${p.fullName} (${p.patientNumber})` }))} />
            <TextField label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)} />
          </>
        )}
        <SelectField label="Department" value={departmentId}
          onChange={(e) => { setDepartmentId(e.target.value); setDoctorId(''); setSlots([]); }}
          options={departments.map((d) => ({ value: d.id, label: d.name ?? '' }))} />
        <SelectField label="Doctor" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)}
          options={doctors.map((d) => ({ value: d.id, label: d.name ?? '' }))} />
        <TextField label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        <SelectField label="Available time" required value={time} onChange={(e) => setTime(e.target.value)}
          options={slots.map((s) => ({ value: s, label: s }))} />
        {doctorId && date && !slots.length && <p className="text-danger">No free time on this date.</p>}
        {error && <p role="alert" className="text-danger">{error}</p>}
        <Button type="submit" className="w-full">Confirm appointment</Button>
      </form>
    </Modal>
  );
}