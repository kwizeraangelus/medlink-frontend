'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Card, DataItem } from './ui/Card';

type Profile = Record<string, string | null>;
const fields = [
  ['patient_number', 'Patient number'], ['full_name', 'Name'], ['gender', 'Gender'],
  ['dob', 'Date of birth'], ['phone', 'Phone'], ['email', 'Email'],
  ['blood_group', 'Blood group'], ['allergies', 'Allergies'], ['emergency_contact', 'Emergency contact'],
];

export function PatientProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => { api<Profile>('/portal/me').then(setProfile).catch(() => {}); }, []);
  if (!profile) return null;

  return (
    <Card title="My information" className="mb-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        {fields.map(([key, label]) => (
          <DataItem key={key} label={label} value={profile[key] || 'Not recorded'} />
        ))}
      </dl>
    </Card>
  );
}