'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';

const blood = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((v) => ({ value: v, label: v }));

export default function CompleteProfilePage() {
  const router = useRouter();
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(e.currentTarget)].filter(([, v]) => v !== ''));
    try {
      await api('/portal/profile', { method: 'PATCH', body: JSON.stringify(values) });
      router.replace('/patient');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <AppShell role="patient">
      <PageTitle title="Complete your profile" description="Needed once, before your dashboard." />
      <Card className="max-w-xl">
        <form onSubmit={submit} className="space-y-4">
          <TextAreaField label="Allergies (write None if you have none)" name="allergies" required />
          <TextAreaField label="Long-term illnesses (optional)" name="chronicConditions" />
          <SelectField label="Blood group (if you know it)" name="bloodGroup" options={blood} />
          <TextField label="Emergency contact (name and phone)" name="emergencyContact" required />
          <TextField label="Address" name="address" required />
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button type="submit">Save and continue</Button>
        </form>
      </Card>
    </AppShell>
  );
}