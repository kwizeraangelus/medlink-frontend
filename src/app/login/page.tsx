'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { api, homeFor, User } from '@/lib/api';

const schema = z.object({
  identifier: z.string().min(1, 'Enter your email or phone number'),
  password: z.string().min(1, 'Enter your password'),
});
type Values = z.infer<typeof schema>;

const journey = ['Registration', 'Triage', 'Consultation', 'Lab and imaging', 'Payment'];

export default function LoginPage() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(values: Values) {
    setError('');
    try {
      const data = await api<{ accessToken: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      sessionStorage.setItem('token', data.accessToken);
      sessionStorage.setItem('user', JSON.stringify(data.user));
      router.push(`/${homeFor[data.user.roles[0]]}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-brand p-14 lg:flex">
        <p className="text-2xl font-semibold">MedLink</p>
        <div>
          <h2 className="max-w-md text-4xl font-semibold leading-tight">
            Linking patients, healthcare and better care.
          </h2>
          <ol className="ml-2 mt-10 border-l-2 border-ink/30">
            {journey.map((step) => (
              <li key={step} className="relative py-3 pl-7 text-lg font-medium">
                <span className="absolute -left-[9px] top-5 size-4 rounded-full border-4 border-ink bg-white" />
                {step}
              </li>
            ))}
          </ol>
        </div>
        <p className="font-medium">One patient, one connected record.</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <Card className="w-full max-w-sm">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <h1 className="text-3xl font-semibold">Sign in</h1>
            <p className="text-muted">Use the account your facility gave you.</p>
            <TextField label="Email or phone number" autoComplete="username"
              error={errors.identifier?.message} {...register('identifier')} />
            <TextField label="Password" type={show ? 'text' : 'password'} autoComplete="current-password"
              error={errors.password?.message} {...register('password')} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
              Show password
            </label>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-danger">{error}</p>}
            <Button type="submit" loading={isSubmitting} className="w-full">Sign in</Button>
            <a href="/activate" className="block text-center underline">First time? Create your account</a>
            
          </form>
          
        </Card>
      </section>
    </main>
  );
}