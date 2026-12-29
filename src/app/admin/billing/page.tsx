'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';
import { rwf } from '@/lib/money';

type Service = { id: string; name: string; type: string; price: string; paymentTiming: string };
const timing = (v: string) => (v === 'BEFORE' ? 'Before the service' : 'After the service');

export default function PricesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [editing, setEditing] = useState<Service | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Service[]>('/billing/services').then(setServices).catch((e: Error) => setError(e.message));
  }, [version]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      await api(`/billing/services/${editing!.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ price: Number(form.get('price')), paymentTiming: form.get('paymentTiming') }),
      });
      setEditing(null);
      setError('');
      setVersion((v) => v + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <>
      <PageTitle title="Prices and rules" description="Price of each service and when it is paid" />
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <Table rows={services} rowKey={(r) => r.id} empty="No services." columns={[
        { header: 'Service', cell: (r) => r.name },
        { header: 'Type', cell: (r) => r.type.toLowerCase() },
        { header: 'Price', align: 'right', cell: (r) => rwf(r.price) },
        { header: 'Payment', cell: (r) => timing(r.paymentTiming) },
        { header: 'Action', cell: (r) => <Button variant="secondary" onClick={() => setEditing(r)}>Edit</Button> },
      ]} />

      {editing && (
        <Modal open title={editing.name} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            <TextField label="Price (RWF)" name="price" type="number" min={0} defaultValue={Number(editing.price)} required />
            <SelectField label="When to pay" name="paymentTiming" defaultValue={editing.paymentTiming} required
              options={['BEFORE', 'AFTER'].map((v) => ({ value: v, label: timing(v) }))} />
            <Button type="submit">Save</Button>
          </form>
        </Modal>
      )}
    </>
  );
}