import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: string;
  delta: string;
  deltaTone?: 'positive' | 'neutral' | 'warning';
}

export function StatCard({ label, value, delta, deltaTone = 'neutral' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#101015] p-5 space-y-2">
      <p className="text-xs font-medium text-[#A1A1AA]">{label}</p>
      <p className="font-display text-3xl font-extrabold tabular-nums text-[#FAFAFA]">{value}</p>
      <p
        className={cn(
          'font-mono text-xs tabular-nums',
          deltaTone === 'positive'
            ? 'text-[#10B981]'
            : deltaTone === 'warning'
              ? 'text-[#F59E0B]'
              : 'text-[#A1A1AA]'
        )}
      >
        {delta}
      </p>
    </div>
  );
}
