'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { DataItem } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';

type V = Record<string, string | null>;
type Data = { patient: V; visits: V[] };

export function SummaryModal({ visitId, onClose }: { visitId: string; onClose: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Data>(`/nursing/visit/${visitId}/summary`).then(setData).catch((e: Error) => setError(e.message));
  }, [visitId]);

  const last = data?.visits.find((v) => v.history || v.medication);

  return (
    <Modal open wide title={data?.patient.name ?? 'Patient summary'} onClose={onClose}>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {data && (
        <>
          <dl className="mb-4 grid gap-3 sm:grid-cols-3">
            <DataItem label="Allergies" value={<span className="text-danger">{data.patient.allergies || 'Not recorded'}</span>} />
            <DataItem label="Long-term illnesses" value={data.patient.chronic || 'Not recorded'} />
            <DataItem label="Blood group" value={data.patient.bloodGroup || 'Not recorded'} />
            <DataItem label="Last recorded history" value={last?.history || 'Not recorded'} />
            <DataItem label="Last recorded medicines" value={last?.medication || 'Not recorded'} />
          </dl>
          <Table rows={data.visits} rowKey={(v) => v.id!} empty="First visit. No previous records." columns={[
            { header: 'Date', cell: (v) => v.date },
            { header: 'Department', cell: (v) => v.department ?? '-' },
            { header: 'Temp °C', cell: (v) => v.temperature ?? '-' },
            { header: 'Blood pressure', cell: (v) => (v.systolic ? `${v.systolic}/${v.diastolic}` : '-') },
            { header: 'Pulse', cell: (v) => v.pulse ?? '-' },
            { header: 'Oxygen %', cell: (v) => v.oxygen ?? '-' },
            { header: 'Weight kg', cell: (v) => v.weight ?? '-' },
            { header: 'Diagnosis', cell: (v) => v.diagnosis ?? '-' },
          ]} />
        </>
      )}
    </Modal>
  );
}