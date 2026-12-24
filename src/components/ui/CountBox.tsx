import { Card } from './Card';

export function CountBox({ label, count }: { label: string; count: number }) {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="text-3xl font-semibold">{count}</p>
    </Card>
  );
}