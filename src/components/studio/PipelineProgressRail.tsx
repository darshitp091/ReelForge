import { AlertCircle, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import type { PipelineStage } from '../../lib/mock-data';
import { cn } from '../../lib/utils';

const STAGES: Array<{ id: PipelineStage; label: string; detail: string }> = [
  { id: 'script', label: 'Script', detail: 'Beat sheet & timing' },
  { id: 'composition', label: 'Composition', detail: 'JSON movie graph' },
  { id: 'render', label: 'Render', detail: '60 fps cloud encode' },
  { id: 'ready_to_publish', label: 'Ready', detail: 'MP4 master cached' },
];

export function PipelineProgressRail({
  stage,
  pct,
}: {
  stage: PipelineStage;
  pct: number;
}) {
  const isFailed = stage === 'failed';
  const normalizedStage: PipelineStage = stage === 'ready' ? 'ready_to_publish' : stage;
  const activeIdx = isFailed ? 2 : STAGES.findIndex((s) => s.id === normalizedStage);

  return (
    <div
      aria-label="Pipeline progress"
      className="rounded-xl border border-white/[0.08] bg-[#101015] p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-semibold text-[#FAFAFA]">
          {isFailed ? 'Pipeline interrupted at Render' : `Stage: ${STAGES[Math.max(0, activeIdx)]?.label}`}
        </span>
        <span className="font-mono text-xs tabular-nums text-[#A1A1AA]">{pct}%</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STAGES.map((st, idx) => {
          const completed =
            !isFailed && (normalizedStage === 'ready_to_publish' || idx < activeIdx);
          const current = !isFailed && normalizedStage !== 'ready_to_publish' && idx === activeIdx;
          const failedHere = isFailed && idx === 2;

          return (
            <div
              key={st.id}
              className={cn(
                'rounded-lg border px-3.5 py-3 space-y-1 transition-colors',
                failedHere
                  ? 'border-[#EF4444]/50 bg-[#EF4444]/10'
                  : completed
                    ? 'border-[#10B981]/40 bg-[#10B981]/10'
                    : current
                      ? 'border-[#6366F1]/60 bg-[#17171E]'
                      : 'border-white/[0.08] bg-[#09090B]'
              )}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                {failedHere ? (
                  <AlertCircle className="h-3.5 w-3.5 text-[#EF4444] shrink-0" />
                ) : completed ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                ) : current ? (
                  <Loader2 className="h-3.5 w-3.5 text-[#818CF8] animate-spin shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-[#71717A] shrink-0" />
                )}
                <span
                  className={cn(
                    failedHere
                      ? 'text-[#EF4444]'
                      : completed || current
                        ? 'text-[#FAFAFA]'
                        : 'text-[#71717A]'
                  )}
                >
                  {st.label}
                </span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] truncate">{st.detail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
