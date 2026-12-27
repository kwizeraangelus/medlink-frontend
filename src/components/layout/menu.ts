export type MenuItem = { label: string; href: string };

export const menus: Record<string, MenuItem[]> = {
  admin: [{ label: 'Dashboard', href: '/admin' }, { label: 'Users', href: '/admin/users' }, { label: 'Prices and rules', href: '/admin/billing' }],
  reception: [{ label: 'Dashboard', href: '/reception' }, { label: 'Patients', href: '/reception/patients' }, { label: 'Visits', href: '/reception/visits' }, { label: 'Appointments', href: '/reception/appointments' },],
  nurse: [{ label: 'Triage queue', href: '/nurse' }],
  doctor: [{ label: 'My patients', href: '/doctor' }],
  lab: [{ label: 'Lab orders', href: '/lab' }],
  imaging: [{ label: 'Imaging orders', href: '/imaging' }],
  pharmacy: [{ label: 'Prescriptions', href: '/pharmacy' }],
  finance: [{ label: 'Payments', href: '/finance' }],
  patient: [{ label: 'My bills', href: '/patient' }, { label: 'Appointments', href: '/patient/appointments' },],
};