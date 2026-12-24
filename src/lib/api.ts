export type User = { id: string; fullName: string; roles: string[] };

export const homeFor: Record<string, string> = {
  ADMIN: 'admin', RECEPTIONIST: 'reception', NURSE: 'nurse', DOCTOR: 'doctor',
  LAB: 'lab', IMAGING: 'imaging', PHARMACIST: 'pharmacy', FINANCE: 'finance',
  PATIENT: 'patient',
};

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = sessionStorage.getItem('token');
  let res: Response;
  try {
    res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 429) throw new Error('Too many attempts. Wait one minute.');
    throw new Error([data.message].flat().join(', ') || 'Something went wrong');
  }
  return data as T;
}