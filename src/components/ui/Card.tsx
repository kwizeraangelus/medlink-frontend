import type { ReactNode } from 'react';

type CardProps = { title?: string; action?: ReactNode; className?: string; children: ReactNode };

export function Card({ title, action, className = '', children }: CardProps) {
  return (
    <section className={`rounded-2xl border border-white/80 bg-white/60 p-5 shadow-sm backdrop-blur-md hover:shadow-md ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function DataItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-lg font-semibold">{value}</dd>
    </div>
  );
}