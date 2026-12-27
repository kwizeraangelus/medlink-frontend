'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { rwf } from '@/lib/money';
import { DataItem } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';
import { Tabs } from '../ui/Tabs';

type R = Record<string, string | null>;
type Data = { profile: R; visits: R[]; bills: R[]; appointments: R[] };

const col = (header: string, key: string) => ({ header, cell: (r: R) => r[key] ?? '-' });
const money = (header: string, key: string) => ({
  header, align: 'right' as const, cell: (r: R) => rwf(r[key] ?? 0),
});

const tables = {
  visits: [col('Visit', 'visit_number'), col('Status', 'status'), col('Type', 'visit_type'),
    col('Department', 'department'), col('Doctor', 'doctor'), col('Opened', 'opened'), col('Closed', 'closed')],
  bills: [col('Invoice', 'invoice_number'), col('Status', 'status'), money('Total', 'total_amount'),
    money('Patient', 'patient_amount'), money('Insurer', 'insurer_amount'),
    money('Paid', 'paid_amount'), money('Balance', 'balance')],
  appointments: [col('Time', 'time'), col('Status', 'status'), col('Department', 'department'),
    col('Doctor', 'doctor'), col('Reason', 'reason')],
};

export function PatientOverview({ id, onClose }: { id: string | number; onClose: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState('profile');
  const [error, setError] = useState('');

  useEffect(() => {
    api<Data>(`/dashboard/patient/${id}`).then(setData).catch((e: Error) => setError(e.message));
  }, [id]);

  return (
    <Modal open wide title={data?.profile.full_name ?? 'Patient'} onClose={onClose}>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {data && (
        <>
          <div className="mb-4">
            <Tabs active={tab} onChange={setTab} tabs={[
              { id: 'profile', label: 'Profile' },
              { id: 'visits', label: `Visits (${data.visits.length})` },
              { id: 'bills', label: `Bills (${data.bills.length})` },
              { id: 'appointments', label: `Appointments (${data.appointments.length})` }]} />
          </div>
          {tab === 'profile' ? (
            <dl className="grid gap-4 sm:grid-cols-3">
              {Object.entries(data.profile).map(([key, value]) => (
                <DataItem key={key} label={key.replaceAll('_', ' ')} value={value || 'Not recorded'} />
              ))}
            </dl>
          ) : (
            <Table rows={data[tab as keyof typeof tables]} rowKey={(r) => r.id!}
              columns={tables[tab as keyof typeof tables]} />
          )}
        </>
      )}
    </Modal>
  );
}