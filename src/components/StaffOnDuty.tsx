'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Table, type Column } from './ui/Table';
import { StatusText } from './ui/Text';

type Staff = {
  id: string; name: string; role: string; department: string | null;
  availability: string; waiting: string;
};

const columns: Column<Staff>[] = [
  { header: 'Name', cell: (s) => s.name },
  { header: 'Role', cell: (s) => s.role.toLowerCase() },
  { header: 'Department', cell: (s) => s.department ?? '-' },
  { header: 'Now', cell: (s) => (
    <StatusText tone={s.availability === 'Available' ? 'success' : 'danger'}>{s.availability}</StatusText>) },
  { header: 'Patients waiting', align: 'right', cell: (s) => s.waiting },
];

export function StaffOnDuty() {
  const [staff, setStaff] = useState<Staff[]>([]);

  useEffect(() => {
    const load = () => api<Staff[]>('/staff/on-duty').then(setStaff).catch(() => {});
    load();
    const timer = setInterval(load, 30000); // refresh every 30 seconds
    return () => clearInterval(timer);
  }, []);

 return <Table columns={columns} rows={staff} rowKey={(s) => s.id} empty="Nobody is on duty." />;
}