'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { SelectField, TextAreaField, TextField } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Table } from '../ui/Table';

type Service = { id: string; name: string; type: string };
type Order = {
  id: string; name: string; urgency: string; status: string;
  bodyRegion: string | null; result: string | null; time: string;
};
type Props = { visitId: string; name: string; onClose: () => void };

export function OrdersModal({ visitId, name, onClose }: Props) {
  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const imaging = services.find((s) => String(s.id) === serviceId)?.type === 'IMAGING';

  useEffect(() => {
    api<Service[]>('/doctor-orders/services').then(setServices).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(() => {
    api<Order[]>(`/doctor-orders/visit/${visitId}`).then(setOrders).catch((e: Error) => setError(e.message));
  }, [visitId, version]);

  async function send(path: string, method: string, body: object) {
    setError('');
    try {
      await api(path, { method, body: JSON.stringify(body) });
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== ''));
    const ok = await send(`/doctor-orders/visit/${visitId}`, 'POST',
      { ...values, serviceId: Number(serviceId) });
    if (ok) { form.reset(); setServiceId(''); }
  }

  return (
    <Modal open wide title={`Lab and imaging: ${name}`} onClose={onClose}>
      <form onSubmit={submit} className="mb-4 grid gap-3 sm:grid-cols-2">
        <SelectField label="Test" required value={serviceId} onChange={(e) => setServiceId(e.target.value)}
          options={services.map((s) => ({ value: s.id, label: `${s.name} (${s.type.toLowerCase()})` }))} />
        <SelectField label="Urgency" name="urgency" required
          options={['ROUTINE', 'URGENT', 'EMERGENCY'].map((v) => ({ value: v, label: v.toLowerCase() }))} />
        {imaging && <TextField label="Body region" name="bodyRegion" required />}
        <div className="sm:col-span-2"><TextAreaField label="Clinical reason" name="reason" required /></div>
        {error && <p role="alert" className="text-danger sm:col-span-2">{error}</p>}
        <Button type="submit" className="sm:col-span-2">Send order</Button>
      </form>

      <Table rows={orders} rowKey={(r) => r.id} empty="No tests ordered." columns={[
        { header: 'Time', cell: (r) => r.time },
        { header: 'Test', cell: (r) => r.bodyRegion ? `${r.name}: ${r.bodyRegion}` : r.name },
        { header: 'Urgency', cell: (r) => r.urgency.toLowerCase() },
        { header: 'Status', cell: (r) => r.status.replace('_', ' ').toLowerCase() },
        { header: 'Result', cell: (r) => r.result ?? '-' },
        { header: 'Action', cell: (r) => r.status === 'REQUESTED' && (
          <Button variant="secondary" onClick={() =>
            send(`/doctor-orders/${r.id}/cancel`, 'PATCH', { reason: 'Cancelled by doctor' })}>
            Cancel
          </Button>) },
      ]} />
    </Modal>
  );
}