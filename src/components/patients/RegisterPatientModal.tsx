'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { api } from '@/lib/api';

export type Patient = {
  id: string | number; patientNumber: string; fullName: string; gender?: string; phone?: string;
};
type Props = { onClose: () => void; onSaved: (p: Patient) => void };

export function RegisterPatientModal({ onClose, onSaved }: Props) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(e.currentTarget)].filter(([, v]) => v !== '')) as Record<string, string>;
    setError('');
    setBusy(true);
    try {
      const saved = await api<{ id: number; patientNumber: string }>('/patients', {
        method: 'POST', body: JSON.stringify(values),
      });
      onSaved({ ...saved, fullName: values.fullName, phone: values.phone, gender: values.gender });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal open title="Register patient" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" name="fullName" required minLength={3} />
        <SelectField label="Gender" name="gender" required
          options={[{ value: 'FEMALE', label: 'Female' }, { value: 'MALE', label: 'Male' }]} />
        <TextField label="Date of birth" name="dateOfBirth" type="date" required
          max={new Date().toISOString().slice(0, 10)} />
        <TextField label="Phone" name="phone" type="tel" required minLength={8} />
        <TextField label="Email (optional)" name="email" type="email" />
        <SelectField label="ID type (not needed for a child)" name="idType"
          options={[{ value: 'NATIONAL_ID', label: 'National ID' }, { value: 'PASSPORT', label: 'Passport' }]} />
        <TextField label="ID number" name="idNumber" />
        {error && <p role="alert" className="text-danger sm:col-span-2">{error}</p>}
        <Button type="submit" loading={busy} className="sm:col-span-2">Register</Button>
      </form>
    </Modal>
  );
}