import type { ReactNode } from 'react';

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string | number;
  empty?: string;
};

export function Table<T>({ columns, rows, rowKey, empty = 'No records yet.' }: Props<T>) {
  const align = (a?: 'left' | 'right') => (a === 'right' ? 'text-right' : 'text-left');

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/80 bg-white/60 shadow-sm backdrop-blur-md">
      <table className="w-full text-sm">
        <thead className="bg-brand-soft">
          <tr>
            {columns.map((c) => (
              <th key={c.header} className={`px-4 py-3 font-semibold ${align(c.align)}`}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={rowKey(row, i)} className="border-t border-gray-100 transition-colors hover:bg-brand-soft/50">
              {columns.map((c) => (
                <td key={c.header} className={`px-4 py-3 ${align(c.align)}`}>{c.cell(row)}</td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-muted">{empty}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}