'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';

type R = Record<string, unknown>;
type Data = {
  visit: R; sections: Record<string, R[]>;
  others: { id: string; visit: string; date: string }[];
};
const show = (v: unknown): string =>
  typeof v === 'object' && v ? Object.entries(v).map(([k, x]) => `${k}: ${show(x)}`).join('; ') : String(v);

const Details = ({ row }: { row: R }) => (
  <dl className="mb-3 border-b pb-2">
    {Object.entries(row)
      .filter(([k, v]) => k !== 'id' && !k.endsWith('_id') && v !== null && v !== '')
      .map(([k, v]) => <div key={k}><dt style={{ display: 'inline' }} className="font-semibold">{k.replaceAll('_', ' ')}: </dt>
        <dd style={{ display: 'inline' }}>{show(v)}</dd></div>)}
  </dl>
);

export default function VisitPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const record = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Data>(`/dashboard/admin/visit/${id}`).then(setData).catch((e: Error) => setError(e.message));
  }, [id]);

  function download() {
    const html = `<meta charset="utf-8"><title>Visit record</title>${record.current!.innerHTML}`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    link.download = `record_${data!.visit.number}_${data!.visit.visit}.html`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  if (!data) return <p>{error || 'Loading…'}</p>;

  return (
    <>
      <Button onClick={download}>Download record</Button>
      <div ref={record} className="mt-4">
        <h2 className="mb-2 text-xl font-semibold">Patient and visit</h2>
        <Details row={data.visit} />
        {Object.entries(data.sections).map(([title, rows]) => (
          <section key={title}>
            <h3 className="mb-2 mt-4 font-semibold">{title}</h3>
            {rows.length ? rows.map((r, i) => <Details key={i} row={r} />) : <p>Nothing recorded.</p>}
          </section>))}
      </div>
      <h3 className="mb-2 mt-6 font-semibold">Other visits of this patient</h3>
      {data.others.map((o) => (
        <Link key={o.id} href={`/admin/visits/${o.id}`} className="mr-4 underline">{o.visit} ({o.date})</Link>))}
    </>
  );
}