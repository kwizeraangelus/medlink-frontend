import type { ComponentProps, ReactNode } from 'react';

const control =
  'mt-1 w-full rounded-lg border border-gray-300 bg-white/70 px-4 py-2.5 outline-none backdrop-blur hover:border-gray-400 focus:border-success focus:bg-white focus:ring-4 focus:ring-brand/50';

type Common = { label: string; error?: string };

function Wrap({ label, error, children }: Common & { children: ReactNode }) {
  return (
    <label className="block font-medium">
      {label}
      {children}
      {error && <span className="mt-1 block text-sm text-danger">{error}</span>}
    </label>
  );
}

export function TextField({ label, error, ...props }: Common & ComponentProps<'input'>) {
  return <Wrap label={label} error={error}><input {...props} className={control} /></Wrap>;
}

export function TextAreaField({ label, error, ...props }: Common & ComponentProps<'textarea'>) {
  return <Wrap label={label} error={error}><textarea rows={4} {...props} className={control} /></Wrap>;
}

export function SelectField({ label, error, options, ...props }:
  Common & ComponentProps<'select'> & { options: { value: string | number; label: string }[] }) {
  return (
    <Wrap label={label} error={error}>
      <select {...props} className={control}>
        <option value="">Choose…</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}