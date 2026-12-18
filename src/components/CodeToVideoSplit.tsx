import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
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
  promptPreview?: string;
  modelSlug?: string;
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
  promptPreview,
  modelSlug,
  mode = 'hero-autotype',
  editable = false,
  onMovieChange,
  streamProgress = 100,
  className,
}: CodeToVideoSplitProps) {
  const reducedMotion = useReducedMotion();
  const [previewMode, setPreviewMode] = useState<'mp4' | 'canvas'>('mp4');
  const [codeTab, setCodeTab] = useState<'json' | 'deapi'>('json');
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

  const deapiPayloadPreview = useMemo(() => {
    const w = movie.width || 1080;
    const h = movie.height || 1920;
    const chosenModel = modelSlug || movie.model || 'Ltx2_5_22B_Dist_INT8';
    const firstText =
      promptPreview ||
      movie.scenes?.[0]?.elements?.find((el) => el.type === 'voice')?.text ||
      movie.scenes?.[0]?.elements?.find((el) => el.type === 'text')?.text ||
      'Cinematic high-detail motion';
    return JSON.stringify(
      {
        endpoint: 'POST https://api.deapi.ai/api/v2/videos/generations',
        body: {
          prompt: firstText,
          model: chosenModel,
          width: w,
          height: h,
          frames: 97,
          fps: 24,
          steps: 8,
        },
      },
      null,
      2
    );
  }, [movie, promptPreview, modelSlug]);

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
  const w = movie.width || 1080;
  const h = movie.height || 1920;
  const frameWidthClass =
    w > h
      ? 'w-full max-w-[460px]'
      : Math.abs(w - h) < 80
        ? 'w-full max-w-[360px]'
        : 'w-[270px] sm:w-[300px]';

  return (
    <div
      className={cn(
        'grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-5',
        className
      )}
    >
      {/* Left: JSON Movie Definition / deAPI Request Inspector */}
      <div className="lg:col-span-7 min-w-0 space-y-2.5">
        {mode === 'live-stream' && (
          <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setCodeTab('json')}
              className={cn(
                'rounded-md px-3 py-1.5 font-mono transition-colors cursor-pointer',
                codeTab === 'json'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              )}
            >
              movie_definition.json
            </button>
            <button
              type="button"
              onClick={() => setCodeTab('deapi')}
              className={cn(
                'rounded-md px-3 py-1.5 font-mono transition-colors cursor-pointer',
                codeTab === 'deapi'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              )}
            >
              deAPI Payload ({w}×{h})
            </button>
          </div>
        )}

        <LiveCompositionPane
          title={codeTab === 'deapi' && mode === 'live-stream' ? 'deapi_v2_request.json' : 'movie_definition.json'}
          value={
            codeTab === 'deapi' && mode === 'live-stream'
              ? deapiPayloadPreview
              : editable
                ? fullJson
                : displayedJson
          }
          readOnly={!editable || codeTab === 'deapi'}
          onChange={editable && codeTab === 'json' ? handleEdit : undefined}
          height={mode === 'hero-autotype' ? '400px' : '420px'}
          className="shadow-2xl"
        />
      </div>

      {/* Right: Output Video inside 3D Phone (hero) or Adaptive Output Viewport (studio) */}
      <div className={cn('lg:col-span-5 z-10 flex flex-col items-center gap-3', mode === 'hero-autotype' && 'lg:-ml-8')}>
        {mode === 'hero-autotype' ? (
          <Hero3D movie={movie} fallbackImage={fallbackImage} />
        ) : (
          <>
            <div
              style={{ aspectRatio: `${w} / ${h}` }}
              className={cn(
                frameWidthClass,
                'rounded-2xl border border-white/[0.12] bg-[#101015] p-2 shadow-2xl overflow-hidden'
              )}
            >
              {hasExternalMp4 && previewMode === 'mp4' ? (
                <video
                  key={renderUrl}
                  src={renderUrl!}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full rounded-xl object-cover bg-[#09090B]"
                />
              ) : (
                <ReelVideoCanvas
                  movie={movie}
                  fallbackImage={fallbackImage}
                  autoPlay
                  showControls
                  className="h-full w-full rounded-xl"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasExternalMp4 && (
                <>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mp4')}
                      className={cn(
                        'rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors',
                        previewMode === 'mp4'
                          ? 'bg-[#6366F1] text-white'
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
                          ? 'bg-[#FAFAFA] text-[#09090B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      )}
                    >
                      Storyboard Canvas
                    </button>
                  </div>
                  <a
                    href={renderUrl!}
                    download
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#17171E] px-3 py-1.5 text-[11px] font-medium text-[#FAFAFA] hover:border-[#6366F1]/60 transition-colors"
                  >
                    <Download className="h-3 w-3" />
                    <span>Download MP4</span>
                  </a>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
