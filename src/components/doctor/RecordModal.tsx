'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { DataItem } from '../ui/Card';
import { Modal } from '../ui/Modal';

type R = Record<string, string | number | null>;
type Data = { visit: R; triage: R[]; comments: { body: string; author: string }[] };
type Props = { visitId: string; canStart: boolean; onClose: () => void; onStarted: () => void };

const fields = [
  ['urgency', 'Urgency'], ['temperature', 'Temperature °C'], ['systolic', 'Systolic'],
  ['diastolic', 'Diastolic'], ['pulse', 'Pulse'], ['respiratory_rate', 'Breaths per minute'],
  ['oxygen_saturation', 'Oxygen %'], ['weight_kg', 'Weight kg'], ['height_cm', 'Height cm'],
  ['pain_score', 'Pain score'], ['symptoms', 'Symptoms'], ['assessment', 'Nursing assessment'],
  ['medical_history', 'Past illnesses'], ['current_medication', 'Current medicines'],
];

export function RecordModal({ visitId, canStart, onClose, onStarted }: Props) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Data>(`/consultations/visit/${visitId}`).then(setData).catch((e: Error) => setError(e.message));
  }, [visitId]);

  async function start() {
    try {
      await api(`/consultations/visit/${visitId}/start`, { method: 'POST' });
      onStarted();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const triage = data?.triage.at(-1);

  return (
    <Modal open wide title={String(data?.visit.full_name ?? 'Patient record')} onClose={onClose}>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      {data && (
        <>
          <p className="mb-3 font-semibold text-danger">Allergies: {data.visit.allergies || 'Not recorded'}</p>
          {triage ? (
            <dl className="mb-4 grid gap-3 sm:grid-cols-3">
              {fields.map(([key, label]) => (
                <DataItem key={key} label={label} value={triage[key] ?? '-'} />))}
            </dl>
          ) : <p className="mb-4 text-muted">No triage for this visit.</p>}
          <h3 className="font-semibold">Comments</h3>
          <ul className="mb-4">
            {data.comments.map((c, i) => <li key={i}><b>{c.author}:</b> {c.body}</li>)}
          </ul>
          {canStart && <Button onClick={start}>Start consultation</Button>}
        </>
      )}
    </Modal>
  );
}