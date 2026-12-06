import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export interface BarPoint {
  label: string;
  value: number;
}

interface BarChartProps {
  // names the measure for screen readers and the table header
  title: string;
  points: readonly BarPoint[];
  formatValue: (value: number) => string;
  className?: string;
}

// keeps edge tooltips inside the card instead of hanging over its border
function tooltipAlign(index: number, count: number) {
  if (index < count / 4) return 'left-0';
  if (index >= (count * 3) / 4) return 'right-0';
  return 'left-1/2 -translate-x-1/2';
}

// first, middle and last labels are enough to read the time axis without overlaps
const showsLabel = (index: number, count: number) =>
  count <= 4 || index === 0 || index === count - 1 || index === Math.floor((count - 1) / 2);

// one measure over time as bars, with a table view for exact numbers
export function BarChart({ title, points, formatValue, className }: BarChartProps) {
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(0, ...points.map((p) => p.value));
  const total = points.reduce((sum, p) => sum + p.value, 0);

  if (points.length === 0 || max === 0) {
    return <p className={cn('py-10 text-center text-sm text-ink-secondary', className)}>Nothing in this period.</p>;
  }

  const peak = points.find((p) => p.value === max)!;

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          Total {formatValue(total)} · Peak {formatValue(max)} ({peak.label})
        </p>
        <Button variant="ghost" size="sm" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>
          {asTable ? 'Show chart' : 'Show as table'}
        </Button>
      </div>

      {asTable ? (
        <div className="max-h-64 overflow-y-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th scope="col" className="px-3 py-2 font-medium">Period</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">{title}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.label} className="border-b border-line last:border-0">
                  <td className="px-3 py-1.5 text-ink-secondary">{p.label}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-ink">{formatValue(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <figure role="img" aria-label={`${title}: total ${formatValue(total)}, highest ${formatValue(max)} on ${peak.label}`}>
          <div className="relative h-48">
            <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" aria-hidden />
            <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-line" aria-hidden />
            <span className="absolute -top-2 right-0 bg-surface pl-1 text-[11px] tabular-nums text-ink-muted" aria-hidden>
              {formatValue(max)}
            </span>
            <div className="absolute inset-0 flex items-end gap-0.5 border-b border-line-strong" aria-hidden>
              {points.map((p, i) => {
                const height = (p.value / max) * 100;
                return (
                  <div key={p.label} className="group relative flex h-full min-w-0 flex-1 items-end">
                    <div
                      className="w-full rounded-t bg-info transition-opacity group-hover:opacity-80"
                      style={{ height: p.value > 0 ? `max(${height}%, 2px)` : 0 }}
                    />
                    <div
                      className={cn(
                        'pointer-events-none absolute z-10 mb-1.5 hidden whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-surface shadow group-hover:block',
                        tooltipAlign(i, points.length),
                      )}
                      style={{ bottom: `${height}%` }}
                    >
                      <span className="font-medium">{formatValue(p.value)}</span> · {p.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-1.5 flex gap-0.5 text-[11px] text-ink-muted" aria-hidden>
            {points.map((p, i) => (
              <span key={p.label} className={cn('min-w-0 flex-1 overflow-visible whitespace-nowrap', i === points.length - 1 && 'text-right')}>
                {showsLabel(i, points.length) ? p.label : ''}
              </span>
            ))}
          </div>
        </figure>
      )}
    </div>
  );
}
