'use client';

import { useEffect, useState } from 'react';
import { CountBox } from '@/components/ui/CountBox';
import { Table } from '@/components/ui/Table';
import { PageTitle } from '@/components/ui/Text';
import { api } from '@/lib/api';
import { rwf } from '@/lib/money';

type Data = {
  today: { patients: string; visits: string; openNow: string; emergencies: string };
  money: { paidToday: string; unpaid: string };
  staff: { role: string; department: string; total: string; available: string | null }[];
};

export default function AdminPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<User | null>(null);

  useEffect(() => {
    const load = () => api<Data>('/dashboard/admin').then(setData).catch((e: Error) => setError(e.message));
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  if (!data) return <p>{error || 'Loading…'}</p>;

  return (
    <>
      <PageTitle title="Dashboard" description="Today at the clinic" />
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <CountBox label="Patients today" count={Number(data.today.patients)} />
        <CountBox label="Visits today" count={Number(data.today.visits)} />
        <CountBox label="Open visits" count={Number(data.today.openNow)} />
        <CountBox label="Emergencies today" count={Number(data.today.emergencies)} />
      </div>
      <div className="mb-6 space-y-1">
        <p>Paid today: <b>{rwf(data.money.paidToday)}</b></p>
        <p>Unpaid balance: <b>{rwf(data.money.unpaid)}</b></p>
      </div>
      <h3 className="mb-2 font-semibold">Staff</h3>
      <Table rows={data.staff} rowKey={(_, i) => i} empty="No staff." columns={[
        { header: 'Role', cell: (r) => r.role.toLowerCase() },
        { header: 'Department', cell: (r) => r.department },
        { header: 'Total', cell: (r) => r.total },
        { header: 'Available now', cell: (r) =>
          ['DOCTOR', 'NURSE'].includes(r.role) ? Number(r.available ?? 0) : '-' },
      ]} />
    </>
  );
}