import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import type { InputType, Reel } from '../../lib/mock-data';
import { getReels } from '../../lib/data/reels';
import { ReelGrid } from '../../components/studio/ReelGrid';
import { cn } from '../../lib/utils';

export function StudioReelsPage() {
  const [reels, setReels] = useState<Reel[]>([]);
  const [search, setSearch] = useState('');
  const [inputType, setInputType] = useState<InputType | 'all'>('all');
  const [stage, setStage] = useState<string>('all');

  useEffect(() => {
    getReels({ search, inputType, stage }).then(setReels);
  }, [search, inputType, stage]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
          Reels Library
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          Search and filter every compiled reel across pipeline stages.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, category, or prompt..."
            aria-label="Search reels"
            className="w-full rounded-lg border border-white/[0.08] bg-[#101015] pl-10 pr-4 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#6366F1] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1">
            {(['all', 'text', 'image', 'video'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setInputType(t)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
                  inputType === t
                    ? 'bg-[#6366F1] text-[#FAFAFA]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by pipeline stage"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="rounded-lg border border-white/[0.08] bg-[#101015] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
          >
            <option value="all">All stages</option>
            <option value="ready">Ready</option>
            <option value="render">Rendering</option>
            <option value="composition">Composing</option>
            <option value="script">Scripting</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <ReelGrid reels={reels} />
    </div>
  );
}
