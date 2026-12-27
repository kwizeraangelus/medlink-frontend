type Props = {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
};

export function Tabs({ tabs, active, onChange }: Props) {
  return (
    <div role="tablist" className="inline-flex gap-1 rounded-xl border border-white/80 bg-white/60 p-1 shadow-sm">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`rounded-lg px-4 py-2 font-semibold ${active === t.id ? 'bg-brand' : 'hover:bg-brand-soft'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}