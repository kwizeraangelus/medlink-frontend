'use client';

import { Loader2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { DataItem } from '@/components/ui/Card';
import { SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { StatusText } from '@/components/ui/Text';
import { api } from '@/lib/api';
import type { Patient } from './RegisterPatientModal';

type Option = { id: string; name: string; patientPercent?: string };
type Check = { eligible: boolean; reason: string; insurer: string; percent: number };
type Body = Record<string, string | number | boolean>;
type Props = { patient: Patient; onClose: () => void; onOpened: (message: string) => void };

export function OpenVisitModal({ patient, onClose, onOpened }: Props) {
  const [departments, setDepartments] = useState<Option[]>([]);
  const [insurers, setInsurers] = useState<Option[]>([]);
  const [sendTo, setSendTo] = useState('TRIAGE');
  const [payment, setPayment] = useState('SELF');
  const [loading, setLoading] = useState('');
  const [check, setCheck] = useState<Check | null>(null);
  const [body, setBody] = useState<Body>({});
  const [error, setError] = useState('');

  useEffect(() => {
    api<Option[]>('/departments').then(setDepartments).catch((e: Error) => setError(e.message));
    api<Option[]>('/insurance/insurers').then(setInsurers).catch((e: Error) => setError(e.message));
  }, []);

  async function open(data: Body) {
    setError('');
    setLoading(`Opening visit for ${patient.fullName}…`);
    try {
      const v = await api<{ visitNumber: string; patientPercent: number }>(
        `/visits/patient/${patient.id}`, { method: 'POST', body: JSON.stringify(data) });
      onOpened(`Visit ${v.visitNumber} opened. Patient pays ${v.patientPercent}%.`);
    } catch (e) {
      setError((e as Error).message);
      setLoading('');
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: Body = { sendTo, emergency: form.get('emergency') === 'on' };
    if (sendTo === 'DEPARTMENT') data.departmentId = Number(form.get('departmentId'));
    if (payment === 'SELF') return open(data);

    data.insurerId = Number(form.get('insurerId'));
    data.memberNumber = String(form.get('memberNumber')).trim();
    setBody(data);
    setError('');
    setLoading(`Contacting the insurer for ${patient.fullName}…`);
    const next = setTimeout(() => setLoading(`Checking ${patient.fullName}'s eligibility…`), 900);
    try {
      const [result] = await Promise.all([
        api<Check>('/insurance/check', {
          method: 'POST',
          body: JSON.stringify({
            patientId: Number(patient.id), insurerId: data.insurerId, memberNumber: data.memberNumber,
          }),
        }),
        new Promise((done) => setTimeout(done, 2000)), // demo delay, so loading is visible
      ]);
      setCheck(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      clearTimeout(next);
      setLoading('');
    }
  }

  function selfPay() {
    const data = { ...body };
    delete data.insurerId;
    delete data.memberNumber;
    open(data);
  }

  return (
    <Modal open title="Open visit" onClose={onClose}>
      <dl className="mb-4 grid grid-cols-3 gap-3">
        <DataItem label="Patient" value={patient.fullName} />
        <DataItem label="Number" value={patient.patientNumber} />
        <DataItem label="Phone" value={patient.phone ?? '-'} />
      </dl>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}

      {loading && (
        <p role="status" className="flex items-center justify-center gap-3 py-8 font-semibold">
          <Loader2 className="animate-spin text-success" /> {loading}
        </p>
      )}

      {!loading && check && (
        <div className="space-y-4">
          <p>
            <StatusText tone={check.eligible ? 'success' : 'danger'}>
              {check.eligible
                ? `Eligible: ${check.insurer}. Patient pays ${check.percent}%.`
                : check.reason}
            </StatusText>
          </p>
          <div className="flex gap-3">
            {check.eligible
              ? <Button onClick={() => open(body)}>Confirm and open visit</Button>
              : <Button onClick={selfPay}>Open as self-pay</Button>}
            <Button variant="secondary" onClick={() => setCheck(null)}>Back</Button>
          </div>
        </div>
      )}

      <form onSubmit={submit} className={loading || check ? 'hidden' : 'space-y-4'}>
        <SelectField label="Send to" value={sendTo} onChange={(e) => setSendTo(e.target.value)} required
          options={[{ value: 'TRIAGE', label: 'Nurse (triage)' }, { value: 'DEPARTMENT', label: 'Department' }]} />
        {sendTo === 'DEPARTMENT' && (
          <SelectField label="Department" name="departmentId" required
            options={departments.map((d) => ({ value: d.id, label: d.name }))} />
        )}
        <SelectField label="Payment" value={payment} onChange={(e) => setPayment(e.target.value)} required
          options={[{ value: 'SELF', label: 'Self-pay (100%)' }, { value: 'INSURANCE', label: 'Insurance' }]} />
        {payment === 'INSURANCE' && (
          <>
            <SelectField label="Insurer" name="insurerId" required
              options={insurers.map((i) => ({
                value: i.id, label: `${i.name} (patient pays ${Number(i.patientPercent)}%)` }))} />
            <TextField label="Card serial number" name="memberNumber" required />
          </>
        )}
        <label className="flex items-center gap-2 font-semibold text-danger">
          <input type="checkbox" name="emergency" /> Emergency
        </label>
        <Button type="submit" className="w-full">
          {payment === 'INSURANCE' ? 'Check eligibility' : 'Open visit'}
        </Button>
      </form>
    </Modal>
  );
}