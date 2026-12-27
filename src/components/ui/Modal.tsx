'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
};

export function Modal({ open, title, onClose, children, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open) dialog?.close();
  }, [open]);

  const width = wide ? 'w-[min(64rem,95vw)]' : 'w-[min(36rem,92vw)]';

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className={`m-auto ${width} rounded-2xl border border-white bg-white/85 p-6 text-ink shadow-xl backdrop-blur-xl backdrop:bg-black/20 backdrop:backdrop-blur-sm`}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 hover:bg-brand-soft">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}