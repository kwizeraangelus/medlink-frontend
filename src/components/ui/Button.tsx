import type { ComponentProps } from 'react';

const styles = {
  primary: 'bg-brand hover:bg-brand-hover text-ink',
  secondary: 'border border-gray-300 bg-white/70 hover:bg-brand-soft text-ink',
  danger: 'bg-danger text-white hover:brightness-90',
};

type Props = ComponentProps<'button'> & { variant?: keyof typeof styles; loading?: boolean };

export function Button({ variant = 'primary', loading, disabled, className = '', children, ...props }: Props) {
  return (
    <button {...props} disabled={disabled || loading}
      className={`rounded-lg px-5 py-2.5 font-semibold active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-60 ${styles[variant]} ${className}`}>
      {loading ? 'Please wait…' : children}
    </button>
  );
}