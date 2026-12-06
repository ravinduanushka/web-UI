import { percentOf } from '@/lib/adminInsights';

export interface BreakdownItem {
  label: string;
  value: number;
}

interface BreakdownListProps {
  items: readonly BreakdownItem[];
  formatValue?: (value: number) => string;
}

// share of a whole per category, each row names itself so colour carries no meaning
export function BreakdownList({ items, formatValue = (v) => v.toLocaleString('en-LK') }: BreakdownListProps) {
  const total = items.reduce((sum, i) => sum + i.value, 0);
  if (total === 0) return <p className="py-6 text-center text-sm text-ink-secondary">Nothing in this period.</p>;

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const share = percentOf(item.value, total) ?? 0;
        return (
          <li key={item.label}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-ink">{item.label}</span>
              <span className="tabular-nums text-ink-secondary">
                {formatValue(item.value)} <span className="text-ink-muted">({share}%)</span>
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-surface-muted" aria-hidden>
              <div className="h-2 rounded-full bg-info" style={{ width: `${share}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
