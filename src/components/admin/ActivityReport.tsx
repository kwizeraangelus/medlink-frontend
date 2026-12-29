'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/Button';
import { CountBox } from '../ui/CountBox';
import { TextField } from '../ui/Field';
import { Table } from '../ui/Table';
import { PageTitle } from '../ui/Text';
import Link from 'next/link';

type Row = { id: string; visitId: string; date: string; patient: string; staff: string; department: string; status: string };
const keys = ['date', 'patient', 'staff', 'department', 'status'] as const;
// quote each cell, and stop spreadsheet formulas
const cell = (v: string) => `"${v.replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
const count = (rows: Row[], key: 'department' | 'staff') =>
  Object.entries(rows.reduce<Record<string, number>>((a, r) => ({ ...a, [r[key]]: (a[r[key]] ?? 0) + 1 }), {}));

export function ActivityReport({ type, title }: { type: string; title: string }) {
  const today = new Date().toLocaleDateString('en-CA');
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`);
  const [to, setTo] = useState(today);
  const [rows, setRows] = useState<Row[]>([]);
  const [department, setDepartment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<Row[]>(`/dashboard/admin/${type}?from=${from}&to=${to}`)
      .then((r) => { setRows(r); setError(''); }).catch((e: Error) => setError(e.message));
  }, [type, from, to]);

  const shown = rows.filter((r) => !department || r.department === department);

  function download() {
    const csv = [keys.join(','), ...shown.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = `${type}_${from}_${to}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <PageTitle title={title} description="Choose a department to see its activity" />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <TextField label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <TextField label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <Button onClick={download} disabled={!shown.length}>Download report</Button>
      </div>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button onClick={() => setDepartment('')}><CountBox label="All departments" count={rows.length} /></button>
        {count(rows, 'department').map(([name, n]) => (
          <button key={name} onClick={() => setDepartment(name)}><CountBox label={name} count={n} /></button>))}
      </div>
      <p className="mb-3">
        <b>{department || 'All departments'}:</b> {count(shown, 'staff').map(([n, c]) => `${n} (${c})`).join(', ')}
      </p>
      <Table rows={shown} rowKey={(r) => r.id} empty="No activity."
       columns={keys.map((k) => ({
  header: k === 'staff' ? 'Doctor / nurse' : k,
  cell: (r: Row) => k === 'patient'
    ? <Link href={`/admin/visits/${r.visitId}`} className="underline">{r[k]}</Link> : r[k],
}))} />
    </>
  );
}