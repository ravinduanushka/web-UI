import type { AdminRange } from '@/types';
import { Select } from '@/components/ui/Select';
import { ADMIN_RANGE_OPTIONS } from '@/config/options';
import { cn } from '@/lib/cn';

interface RangeSelectProps {
  value: AdminRange;
  onChange: (range: AdminRange) => void;
  className?: string;
}

export function RangeSelect({ value, onChange, className }: RangeSelectProps) {
  return (
    <Select
      aria-label="Date range"
      placeholder="Date range"
      options={ADMIN_RANGE_OPTIONS}
      value={value}
      onValueChange={(v) => onChange(v as AdminRange)}
      className={cn('sm:w-44', className)}
    />
  );
}
