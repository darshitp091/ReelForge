import type { CreditUsage } from '../../lib/mock-data';
import { formatDateShort, formatRelativeTime } from '../../lib/utils';

export function CreditUsageMeter({ usage }: { usage: CreditUsage }) {
  const spentPct = Math.min(
    100,
    Math.round((usage.credits_spent / Math.max(1, usage.monthly_allowance)) * 100)
  );
  const remainingPct = Math.max(0, 100 - spentPct);

  return (
    <div className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-6 sm:p-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4FF38]">Render Credit Pool · {usage.plan_name}</p>
          <h2 className="font-display text-3xl font-extrabold tabular-nums text-[#FAFAFA]">
            {usage.credits_remaining} credits remaining
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            {usage.credits_spent} of {usage.monthly_allowance} monthly credits spent · Resets{' '}
            {formatDateShort(usage.reset_date)}
          </p>
        </div>

        <span className="font-mono text-2xl font-bold tabular-nums text-[#FAFAFA]">
          {remainingPct}% left
        </span>
      </div>

      {/* Prominent dual-track progress meter */}
      <div className="space-y-2">
        <div
          role="progressbar"
          aria-valuenow={usage.credits_remaining}
          aria-valuemin={0}
          aria-valuemax={usage.monthly_allowance}
          aria-label="Remaining render credits"
          className="h-3.5 w-full overflow-hidden rounded-full bg-white/[0.08]"
        >
          <div
            className="h-full rounded-full bg-[#D4FF38] transition-all duration-300"
            style={{ width: `${remainingPct}%` }}
          />
        </div>
        <div className="flex justify-between font-mono text-[11px] tabular-nums text-[#71717A]">
          <span>0 cr</span>
          <span>{Math.round(usage.monthly_allowance / 2)} cr</span>
          <span>{usage.monthly_allowance} cr allowance</span>
        </div>
      </div>

      {/* Recent credit deductions */}
      <div className="border-t border-white/[0.08] pt-5 space-y-3">
        <h3 className="text-xs font-semibold text-[#FAFAFA]">Recent Compute Ledger</h3>
        <div className="divide-y divide-white/[0.06]">
          {usage.recent_ledger.slice(0, 5).map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="text-[#FAFAFA] font-medium truncate">{entry.reel_title}</p>
                <p className="text-[#A1A1AA]">{entry.action}</p>
              </div>
              <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
                <span className="text-[#F59E0B]">-{entry.credits} cr</span>
                <span className="text-[#71717A]">{formatRelativeTime(entry.timestamp)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
