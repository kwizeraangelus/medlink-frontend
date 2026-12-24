import type { ReactNode } from 'react';

export function PageTitle({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {description && <p className="mt-1 text-muted">{description}</p>}
    </header>
  );
}

const tones = { success: 'text-success', danger: 'text-danger', normal: 'text-ink' };

export function StatusText({ tone = 'normal', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`font-semibold ${tones[tone]}`}>{children}</span>;
}