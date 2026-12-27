'use client';

import { useEffect, useState } from 'react';
import { ScheduleModal, type Appointment } from '@/components/appointments/ScheduleModal';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Table, type Column } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';

const groups: Record<string, string[]> = {
  waiting: ['REQUESTED', 'RECOMMENDED'], confirmed: ['CONFIRMED'], cancelled: ['CANCELLED'],
};

export default function AppointmentsPage() {
  const [all, setAll] = useState<Appointment[]>([]);
  const [tab, setTab] = useState('waiting');
  const [editing, setEditing] = useState<Appointment | 'new' | null>(null);
  const [cancelling, setCancelling] = useState<Appointment | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Appointment[]>('/appointments').then(setAll).catch((e: Error) => setError(e.message));
  }, [version]);

  const refresh = () => { setEditing(null); setCancelling(null); setReason(''); setVersion((v) => v + 1); };

  async function cancel() {
    try {
      await api(`/appointments/${cancelling!.id}/cancel`, { method: 'PATCH', body: JSON.stringify({ reason }) });
      refresh();
    } catch (e) {
      setError((e as Error).message);
      setCancelling(null);
    }
  }

  const columns: Column<Appointment>[] = [
    { header: 'Patient', cell: (a) => <><b>{a.patient}</b><div className="text-muted">{a.phone}</div></> },
    { header: 'Reason', cell: (a) => (a.cancelReason ? `${a.reason} (cancelled: ${a.cancelReason})` : a.reason) },
    { header: 'Type', cell: (a) => (a.status === 'RECOMMENDED' ? 'Follow-up' : a.status.toLowerCase()) },
    { header: 'Wanted', cell: (a) => `${a.preferredDate} ${a.preferredTime ?? ''}` },
    { header: 'Confirmed time', cell: (a) => a.scheduledAt ?? '-' },
    { header: 'Department / Doctor', cell: (a) => (
  <>{a.department ?? '-'}<div className="text-muted">{a.doctor ?? 'Any doctor'}</div></>) },
    { header: 'Action', cell: (a) => a.status !== 'CANCELLED' && (
      <div className="flex gap-2">
        <Button onClick={() => setEditing(a)}>{a.status === 'CONFIRMED' ? 'Change' : 'Confirm'}</Button>
        <Button variant="secondary" onClick={() => setCancelling(a)}>Cancel</Button>
      </div>) },
  ];

  return (
    <>
      <PageTitle title="Appointments" description="Confirm requests and follow-ups." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs active={tab} onChange={setTab} tabs={[
          { id: 'waiting', label: 'To confirm' }, { id: 'confirmed', label: 'Confirmed' },
          { id: 'cancelled', label: 'Cancelled' }]} />
        <Button onClick={() => setEditing('new')}>New appointment</Button>
      </div>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <Table columns={columns} rows={all.filter((a) => groups[tab].includes(a.status))}
        rowKey={(a) => a.id} empty="No appointments here." />

      {editing && (
        <ScheduleModal appointment={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)} onDone={refresh} />
      )}
      {cancelling && (
        <Modal open title="Cancel appointment" onClose={() => setCancelling(null)}>
          <TextField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button variant="danger" className="mt-4" disabled={!reason.trim()} onClick={cancel}>
            Cancel appointment
          </Button>
        </Modal>
      )}
    </>
  );
}