'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { PageTitle, StatusText } from '@/components/ui/Text';
import { api } from '@/lib/api';

type User = {
  id: string; fullName: string; email: string | null; isActive: number | string;
  role: string; departmentId: string | null;
  phone: string | null; nationalId: string | null;
};
type Department = { id: string; name: string };
const roles = ['ADMIN', 'RECEPTIONIST', 'NURSE', 'DOCTOR', 'LAB', 'IMAGING', 'PHARMACIST', 'FINANCE'];

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const options = departments.map((d) => ({ value: d.id, label: d.name }));
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<User | null>(null);

  useEffect(() => {
  api<User[]>(`/users?q=${encodeURIComponent(query)}`).then(setUsers).catch((e: Error) => setError(e.message));
  api<Department[]>('/departments').then(setDepartments).catch((e: Error) => setError(e.message));
}, [version, query]);

  async function send(path: string, method: string, body?: object) {
    setError('');
    try {
      await api(path, { method, body: body && JSON.stringify(body) });
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries([...new FormData(e.currentTarget)].filter(([, v]) => v !== ''));
    const ok = await send('/users', 'POST',
      { ...values, ...(values.departmentId && { departmentId: Number(values.departmentId) }) });
    if (ok) setAdding(false);
  }

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageTitle title="Users" description="Staff and patient accounts" />
        <Button onClick={() => { setError(''); setAdding(true); }}>Add staff</Button>
      </div>
      {error && !adding && <p role="alert" className="mb-3 text-danger">{error}</p>}



      <div className="mb-4">
  <TextField label="Search name, email, phone or ID number" value={query}
    onChange={(e) => setQuery(e.target.value)} />
</div>
{selected && (
  <Modal open title={selected.fullName} onClose={() => setSelected(null)}>
    <p>Role: {selected.role.toLowerCase()}</p>
    <p>Email: {selected.email ?? '-'}</p>
    <p>Phone: {selected.phone ?? '-'}</p>
    <p>ID number: {selected.nationalId ?? '-'}</p>
    <p>Department: {departments.find((d) => String(d.id) === String(selected.departmentId))?.name ?? '-'}</p>
  </Modal>
)}

      <Table rows={users} rowKey={(r) => `${r.id}-${r.role}`} empty="No users." columns={[
        { header: 'Name', cell: (r) => <><button className="font-bold underline" onClick={() => setSelected(r)}>{r.fullName}</button><div className="text-muted">{r.email}</div></> },
        { header: 'Role', cell: (r) => r.role.toLowerCase() },
        { header: 'Department', cell: (r) => r.role === 'PATIENT' ? '-' : (
          <SelectField label="" aria-label={`Department of ${r.fullName}`} value={r.departmentId ?? ''}
            onChange={(e) => e.target.value && send(`/staff/${r.id}/department/${e.target.value}`, 'PATCH')}
            options={options} />) },
        { header: 'Status', cell: (r) => (
          <StatusText tone={Number(r.isActive) ? 'success' : 'danger'}>
            {Number(r.isActive) ? 'active' : 'disabled'}
          </StatusText>) },
        { header: 'Action', cell: (r) => (
          <Button variant="secondary" onClick={() => {
            const action = Number(r.isActive) ? 'deactivate' : 'activate';
            if (window.confirm(`${action} ${r.fullName}?`)) send(`/users/${r.id}/${action}`, 'PATCH');
          }}>
            {Number(r.isActive) ? 'Disable' : 'Enable'}
          </Button>) },
      ]} />

      {adding && (
        <Modal open title="Add staff" onClose={() => setAdding(false)}>
          <form onSubmit={create} className="space-y-3">
            <TextField label="Full name" name="fullName" minLength={3} required />
            <TextField label="Email" name="email" type="email" required />
            <TextField label="Phone (optional)" name="phone" />
            <TextField label="ID number (16 digits)" name="nationalId" pattern="[0-9]{16}" required />
            <TextField label="Password (12 characters or more)" name="password" type="password" minLength={12} required />
            <SelectField label="Role" name="role" required
              options={roles.map((v) => ({ value: v, label: v.toLowerCase() }))} />
            <SelectField label="Department (required for nurse)" name="departmentId" options={options} />
            {error && <p role="alert" className="text-danger">{error}</p>}
            <Button type="submit">Create</Button>
          </form>
        </Modal>
      )}
    </>
  );
}