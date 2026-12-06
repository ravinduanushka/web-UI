import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  // short supporting text e.g. "3 this month"
  hint?: string;
  className?: string;
}

// metric tile used on dashboards with centered details and hover popup transition
export function StatCard({ label, value, hint, className }: StatCardProps) {
  return (
    <Card className={cn("group flex flex-col items-center justify-center p-5 text-center cursor-pointer transition-all duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.02] border-0 bg-gradient-to-b from-[#120a07] to-[#2a140b] shadow-lg shadow-black/10 hover:shadow-xl hover:shadow-coral/20", className)}>
      <p className="text-sm font-medium text-white/60 transition-colors duration-200 group-hover:text-white">
        {label}
      </p>
      <p className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-white/50">{hint}</p>}
    </Card>
  );
}
