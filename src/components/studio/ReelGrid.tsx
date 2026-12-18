import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Film, Image as ImageIcon, Type } from 'lucide-react';
import type { InputType, PipelineStage, Reel } from '../../lib/mock-data';
import { cn, formatDuration, formatNumber, formatRelativeTime } from '../../lib/utils';

const STAGE_LABEL: Record<PipelineStage, { text: string; colorClass: string; Icon: typeof CheckCircle2 }> = {
  ready: { text: 'Ready', colorClass: 'text-[#10B981]', Icon: CheckCircle2 },
  ready_to_publish: { text: 'Ready to publish', colorClass: 'text-[#10B981]', Icon: CheckCircle2 },
  render: { text: 'Rendering', colorClass: 'text-[#818CF8]', Icon: Clock },
  composition: { text: 'Composing', colorClass: 'text-[#F59E0B]', Icon: Clock },
  script: { text: 'Scripting', colorClass: 'text-[#A1A1AA]', Icon: Clock },
  failed: { text: 'Failed', colorClass: 'text-[#EF4444]', Icon: AlertCircle },
};

const INPUT_ICON: Record<InputType, typeof Type> = {
  text: Type,
  image: ImageIcon,
  video: Film,
};

export function ReelCard({ reel }: { reel: Reel }) {
  const stageMeta = STAGE_LABEL[reel.stage];
  const StageIcon = stageMeta.Icon;
  const TypeIcon = INPUT_ICON[reel.input_type];

  return (
    <Link
      to={`/studio/reels/${reel.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#101015] hover:border-[#6366F1]/50 transition-colors"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#17171E]">
        <img
          src={reel.thumbnail_url}
          alt={reel.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101015] via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-[#FAFAFA]">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] bg-black/65 px-2 py-0.5 rounded">
            <TypeIcon className="h-3 w-3" />
            <span className="capitalize">{reel.input_type}</span>
          </span>
          <span className="font-mono text-[11px] tabular-nums bg-black/65 px-2 py-0.5 rounded">
            {reel.aspect_ratio || '9:16'} · {formatDuration(reel.duration_sec)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
        <div className="space-y-1.5">
          <h3 className="font-display text-base font-bold text-[#FAFAFA] line-clamp-1 group-hover:text-[#818CF8] transition-colors">
            {reel.title}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A1A1AA]">
            <span>{reel.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatRelativeTime(reel.created_at)}</span>
            {reel.views > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatNumber(reel.views)} views</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs">
          <span className={cn('inline-flex items-center gap-1.5 font-medium', stageMeta.colorClass)}>
            <StageIcon className="h-3.5 w-3.5" />
            <span>
              {stageMeta.text} {reel.pct < 100 ? `(${reel.pct}%)` : ''}
            </span>
          </span>
          <span className="font-mono text-[11px] text-[#71717A]">
            {reel.is_public ? 'Public' : 'Private'}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ReelGrid({ reels }: { reels: Reel[] }) {
  if (reels.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#101015] p-12 text-center space-y-3">
        <p className="font-display text-xl font-bold text-[#FAFAFA]">No matching reels</p>
        <p className="text-sm text-[#A1A1AA]">
          Adjust your search query or input filter, or compile a new reel in Studio.
        </p>
        <Link
          to="/studio/create"
          className="inline-block rounded-lg bg-[#17171E] border border-white/[0.12] px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#6366F1]/50"
        >
          Create New Reel
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {reels.map((reel) => (
        <ReelCard key={reel.id} reel={reel} />
      ))}
    </div>
  );
}
