'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { SelectField, TextAreaField, TextField } from '../ui/Field';
import { Modal } from '../ui/Modal';

type Values = Record<string, string>;
type Consultation = { id: string; draft: Values | string | null; finalized_at: string | null };
type Props = { visitId: string; name: string; onClose: () => void; onDone: () => void };

const areas: [string, string, boolean][] = [
  ['complaint', 'Presenting complaint', true],
  ['history', 'History of the illness and past history', false],
  ['currentMedication', 'Medication history', false],
  ['examination', 'Physical examination', true],
  ['clinicalFindings', 'Clinical findings', false],
  ['treatmentPlan', 'Treatment plan', true],
  ['patientAdvice', 'Advice to the patient', false],
  ['comment', 'Doctor comment', true],
];
const opts = (...v: string[]) => v.map((x) => ({ value: x, label: x.toLowerCase() }));

export function ConsultationModal({ visitId, name, onClose, onDone }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [draft, setDraft] = useState<Values>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    api<{ consultation?: Consultation }>(`/consultations/visit/${visitId}`)
      .then(({ consultation: c }) => {
        if (!c) return setMessage('No consultation found. Start it first.');
        setDraft(typeof c.draft === 'string' ? JSON.parse(c.draft) : (c.draft ?? {}));
        setConsultation(c);
      })
      .catch((e: Error) => setMessage(e.message));
  }, [visitId]);

  const values = () =>
    Object.fromEntries([...new FormData(form.current!)].filter(([k, v]) => k !== 'confirm' && v !== ''));

  async function send(action: 'draft' | 'finalize') {
    setMessage('');
    try {
      await api(`/consultations/${consultation!.id}/${action}`, {
        method: action === 'draft' ? 'PATCH' : 'POST',
        body: JSON.stringify(values()),
      });
      if (action === 'draft') setMessage('Draft saved.');
      else onDone();
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  function finalize(e: FormEvent) {
    e.preventDefault();
    send('finalize');
  }

  return (
    <Modal open wide title={`Consultation: ${name}`} onClose={onClose}>
      {message && <p role="status" className="mb-3 font-semibold">{message}</p>}
      {consultation?.finalized_at && <p className="text-success">This consultation is finalized.</p>}
      {consultation && !consultation.finalized_at && (
        <form ref={form} onSubmit={finalize} className="grid gap-3 sm:grid-cols-2">
          <TextField label="How long?" name="symptomDuration" defaultValue={draft.symptomDuration} />
          <TextField label="Diagnosis" name="diagnosis" required defaultValue={draft.diagnosis} />
          <SelectField label="Diagnosis type" name="diagnosisType" required
            defaultValue={draft.diagnosisType ?? ''} options={opts('PROVISIONAL', 'DIFFERENTIAL', 'FINAL')} />
          <SelectField label="Outcome" name="disposition" defaultValue={draft.disposition ?? 'HOME'}
            options={opts('HOME', 'REFERRAL', 'ADMISSION')} />
          <TextField label="Follow-up date" name="followUpDate" type="date" defaultValue={draft.followUpDate} />
          {areas.map(([key, label, required]) => (
            <div key={key} className="sm:col-span-2">
              <TextAreaField label={label} name={key} required={required} defaultValue={draft[key]} />
            </div>
          ))}
          <label className="flex items-center gap-2 font-medium sm:col-span-2">
            <input type="checkbox" name="confirm" required />
            I have checked these notes. They cannot be edited after finalizing.
          </label>
          <div className="flex gap-3 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => send('draft')}>Save draft</Button>
            <Button type="submit">Finalize consultation</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}