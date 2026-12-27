'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { api } from '@/lib/api';

export default function ActivatePage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [step, setStep] = useState<'find' | 'password'>('find');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setError('');
    setBusy(true);
    try {
      if (step === 'find') {
        const { status } = await api<{ status: string }>('/activation/check', {
          method: 'POST', body: JSON.stringify({ identifier }),
        });
        if (status === 'NEW') setStep('password');
        else if (status === 'ACTIVE') setError('You already have an account. Please sign in.');
        else setError('We cannot find you. Ask reception to register you first.');
      } else {
        await api('/activation', { method: 'POST', body: JSON.stringify({ ...values, identifier }) });
        router.push('/login');
      }
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <form onSubmit={submit} className="space-y-4">
          <h1 className="text-2xl font-semibold">Create your account</h1>
          <TextField label="Email or phone number" value={identifier} required
            readOnly={step === 'password'} onChange={(e) => setIdentifier(e.target.value)} />
          {step === 'password' && (
            <>
              <TextField key="code" label="Code from reception" name="code" required maxLength={8} />
              <TextField label="Password (12 characters or more)" name="password" type="password" required minLength={12} />
              <TextField label="Confirm password" name="confirmPassword" type="password" required />
            </>
          )}
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button type="submit" loading={busy} className="w-full">
            {step === 'find' ? 'Continue' : 'Create account'}
          </Button>
          <a href="/login" className="block text-center underline">Back to sign in</a>
        </form>
      </Card>
    </main>
  );
}