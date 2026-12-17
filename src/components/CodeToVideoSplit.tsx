import { useEffect, useMemo, useState } from 'react';
import type { MovieDefinition } from '../lib/mock-data';
import { useReducedMotion } from '../lib/hooks/useReducedMotion';
import { LiveCompositionPane } from './LiveCompositionPane';
import { Hero3D } from './Hero3D';
import { ReelVideoCanvas } from './ReelVideoCanvas';
import { cn } from '../lib/utils';

interface CodeToVideoSplitProps {
  movie: MovieDefinition;
  fallbackImage?: string;
  renderUrl?: string | null;
  mode?: 'hero-autotype' | 'live-stream';
  editable?: boolean;
  onMovieChange?: (next: MovieDefinition) => void;
  streamProgress?: number; // 0..100
  className?: string;
}

export function CodeToVideoSplit({
  movie,
  fallbackImage,
  renderUrl,
  mode = 'hero-autotype',
  editable = false,
  onMovieChange,
  streamProgress = 100,
  className,
}: CodeToVideoSplitProps) {
  const reducedMotion = useReducedMotion();
  const [previewMode, setPreviewMode] = useState<'mp4' | 'canvas'>('mp4');
  const fullJson = useMemo(() => JSON.stringify(movie, null, 2), [movie]);
  const lines = useMemo(() => fullJson.split('\n'), [fullJson]);
  const [visibleLineCount, setVisibleLineCount] = useState<number>(
    mode === 'hero-autotype' && !reducedMotion ? 8 : lines.length
  );

  useEffect(() => {
    if (reducedMotion || mode !== 'hero-autotype') {
      setVisibleLineCount(lines.length);
      return;
    }

    setVisibleLineCount(6);
    const interval = setInterval(() => {
      setVisibleLineCount((prev) => {
        if (prev >= lines.length) {
          return prev;
        }
        return prev + 1;
      });
    }, 55);

    return () => clearInterval(interval);
  }, [lines.length, mode, reducedMotion]);

  const displayedJson = useMemo(() => {
    if (mode === 'live-stream') {
      const targetLines = Math.max(4, Math.round((streamProgress / 100) * lines.length));
      return lines.slice(0, targetLines).join('\n');
    }
    return lines.slice(0, visibleLineCount).join('\n');
  }, [lines, visibleLineCount, mode, streamProgress]);

  const handleEdit = (raw: string) => {
    if (!onMovieChange) return;
    try {
      const parsed = JSON.parse(raw) as MovieDefinition;
      if (parsed && Array.isArray(parsed.scenes)) {
        onMovieChange(parsed);
      }
    } catch {
      // Wait for valid JSON while typing
    }
  };

  const hasExternalMp4 = Boolean(renderUrl && /^https?:\/\//i.test(renderUrl));

  return (
    <div
      className={cn(
        'grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-4',
        className
      )}
    >
      {/* Left: Literal JSON Movie Definition */}
      <div className="lg:col-span-7 min-w-0">
        <LiveCompositionPane
          title="movie_definition.json"
          value={editable ? fullJson : displayedJson}
          readOnly={!editable}
          onChange={editable ? handleEdit : undefined}
          height={mode === 'hero-autotype' ? '400px' : '430px'}
          className="shadow-2xl"
        />
      </div>

      {/* Right: Output Video inside 3D Phone (hero) or Deterministic Player / Rendered MP4 (studio) */}
      <div className="lg:col-span-5 lg:-ml-8 z-10 flex flex-col items-center gap-2.5">
        {mode === 'hero-autotype' ? (
          <Hero3D movie={movie} fallbackImage={fallbackImage} />
        ) : (
          <>
            <div className="w-[270px] sm:w-[300px] aspect-[9/16] rounded-[28px] border border-white/[0.14] bg-[#0B0B0D] p-2 shadow-2xl">
              {hasExternalMp4 && previewMode === 'mp4' ? (
                <video
                  key={renderUrl}
                  src={renderUrl!}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full rounded-[22px] object-cover bg-[#050505]"
                />
              ) : (
                <ReelVideoCanvas
                  movie={movie}
                  fallbackImage={fallbackImage}
                  autoPlay
                  showControls
                  className="h-full w-full rounded-[22px]"
                />
              )}
            </div>
            {hasExternalMp4 && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#0B0B0D] p-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewMode('mp4')}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors',
                    previewMode === 'mp4'
                      ? 'bg-[#D4FF38] text-[#050505]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  )}
                >
                  Rendered AI MP4
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('canvas')}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors',
                    previewMode === 'canvas'
                      ? 'bg-[#FAFAFA] text-[#050505]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  )}
                >
                  Storyboard Canvas
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
