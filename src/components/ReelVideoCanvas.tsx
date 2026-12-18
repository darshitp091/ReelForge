import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { MovieDefinition } from '../lib/mock-data';
import { useReducedMotion } from '../lib/hooks/useReducedMotion';
import { cn, formatDuration } from '../lib/utils';

interface ReelVideoCanvasProps {
  movie: MovieDefinition;
  fallbackImage?: string;
  autoPlay?: boolean;
  showControls?: boolean;
  className?: string;
  activeTimeOverride?: number;
}

export function ReelVideoCanvas({
  movie,
  fallbackImage,
  autoPlay = true,
  showControls = true,
  className,
  activeTimeOverride,
}: ReelVideoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(autoPlay && !reducedMotion);
  const [currentTime, setCurrentTime] = useState(0);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoCacheRef = useRef<Map<string, HTMLVideoElement>>(new Map());

  const targetW = movie.width || 1080;
  const targetH = movie.height || 1920;
  const { canvasW, canvasH } = useMemo(() => {
    const maxDim = 768;
    if (targetW >= targetH) {
      return {
        canvasW: maxDim,
        canvasH: Math.max(288, Math.round((maxDim * targetH) / Math.max(1, targetW))),
      };
    }
    return {
      canvasW: Math.max(288, Math.round((maxDim * targetW) / Math.max(1, targetH))),
      canvasH: maxDim,
    };
  }, [targetW, targetH]);

  const totalDuration = useMemo(() => {
    const sum = movie.scenes.reduce((acc, s) => acc + (s.duration || 4), 0);
    return Math.max(1, sum);
  }, [movie]);

  useEffect(() => {
    setPlaying(autoPlay && !reducedMotion);
  }, [autoPlay, reducedMotion]);

  // Preload all scene images & video elements referenced in movie_definition
  useEffect(() => {
    const imgSrcs = new Set<string>();
    const vidSrcs = new Set<string>();
    if (fallbackImage) imgSrcs.add(fallbackImage);
    movie.scenes.forEach((sc) => {
      sc.elements.forEach((el) => {
        if (!el.src) return;
        if (el.type === 'video' || /\.(mp4|mov|webm)(\?|$)/i.test(el.src)) {
          vidSrcs.add(el.src);
        } else {
          imgSrcs.add(el.src);
        }
      });
    });

    imgSrcs.forEach((src) => {
      if (!imageCacheRef.current.has(src)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = src;
        imageCacheRef.current.set(src, img);
      }
    });

    vidSrcs.forEach((src) => {
      if (!videoCacheRef.current.has(src)) {
        const vid = document.createElement('video');
        vid.crossOrigin = 'anonymous';
        vid.muted = true;
        vid.playsInline = true;
        vid.loop = true;
        vid.preload = 'metadata';
        vid.src = src;
        videoCacheRef.current.set(src, vid);
      }
    });
  }, [movie, fallbackImage]);

  // Playback clock
  useEffect(() => {
    if (typeof activeTimeOverride === 'number') {
      setCurrentTime(activeTimeOverride % totalDuration);
      return;
    }
    if (!playing) return;

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setCurrentTime((prev) => (prev + dt) % totalDuration);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, totalDuration, activeTimeOverride]);

  // Deterministic frame renderer driven straight from MovieDefinition
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Resolve active scene at currentTime
    let elapsed = 0;
    let activeScene = movie.scenes[0];
    let localTime = 0;
    let sceneIndex = 0;

    for (let i = 0; i < movie.scenes.length; i++) {
      const sc = movie.scenes[i];
      if (currentTime <= elapsed + sc.duration || i === movie.scenes.length - 1) {
        activeScene = sc;
        localTime = Math.max(0, currentTime - elapsed);
        sceneIndex = i;
        break;
      }
      elapsed += sc.duration;
    }

    // Background fill
    ctx.fillStyle = activeScene?.background_color || activeScene?.['background-color'] || '#09090B';
    ctx.fillRect(0, 0, w, h);

    if (!activeScene) return;

    const sceneProgress = Math.min(1, localTime / Math.max(0.1, activeScene.duration));

    // Render image / video elements first
    for (const el of activeScene.elements) {
      if (el.type === 'video' && el.src) {
        const vid = videoCacheRef.current.get(el.src);
        if (vid && vid.readyState >= 2 && vid.videoWidth > 0) {
          if (playing && vid.paused) {
            void vid.play().catch(() => {});
          }
          const vRatio = vid.videoWidth / vid.videoHeight;
          const canvasRatio = w / h;
          let drawW = w;
          let drawH = h;
          if (vRatio > canvasRatio) {
            drawH = h;
            drawW = drawH * vRatio;
          } else {
            drawW = w;
            drawH = drawW / vRatio;
          }
          ctx.drawImage(vid, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
          continue;
        }
      }

      if (el.type === 'image' || el.type === 'video') {
        const src = (el.type === 'image' ? el.src : fallbackImage) || fallbackImage;
        const img = src ? imageCacheRef.current.get(src) : undefined;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          const scale =
            el.animation === 'zoom-out'
              ? 1.12 - sceneProgress * 0.08
              : 1.02 + sceneProgress * 0.08;
          const imgRatio = img.naturalWidth / img.naturalHeight;
          const canvasRatio = w / h;
          let drawW = w;
          let drawH = h;
          if (imgRatio > canvasRatio) {
            drawH = h * scale;
            drawW = drawH * imgRatio;
          } else {
            drawW = w * scale;
            drawH = drawW / imgRatio;
          }
          const offsetX = (w - drawW) / 2;
          const offsetY = (h - drawH) / 2;
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          ctx.restore();
        } else {
          const grad = ctx.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, '#101015');
          grad.addColorStop(1, '#17171E');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }
      }
    }

    // Measured editorial contrast scrim
    const scrim = ctx.createLinearGradient(0, h * 0.4, 0, h);
    scrim.addColorStop(0, 'rgba(9, 9, 11, 0.06)');
    scrim.addColorStop(0.55, 'rgba(9, 9, 11, 0.52)');
    scrim.addColorStop(1, 'rgba(9, 9, 11, 0.9)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);

    // Top subtle frame counter rule
    ctx.fillStyle = 'rgba(250, 250, 250, 0.72)';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SCENE 0${sceneIndex + 1} / 0${movie.scenes.length}`, 22, 32);

    ctx.textAlign = 'right';
    ctx.fillText(`${targetW}×${targetH} · ${movie.fps || 60} FPS`, w - 22, 32);

    // Render deterministic text elements from JSON scaled against targetW × targetH
    for (const el of activeScene.elements) {
      if (el.type === 'text' && el.text) {
        const elStart = el.start ?? 0;
        const elDur = el.duration ?? activeScene.duration;
        if (localTime < elStart || localTime > elStart + elDur) continue;
        const enterProgress = Math.min(1, (localTime - elStart) / 0.28);
        const eased = 1 - Math.pow(1 - enterProgress, 3);

        ctx.save();
        ctx.globalAlpha = eased;
        const scaleX = w / targetW;
        const scaleY = h / targetH;
        const uniformScale = Math.min(scaleX, scaleY);
        const px = (el.position?.x ?? targetW / 2) * scaleX;
        const py = (el.position?.y ?? targetH * 0.72) * scaleY + (1 - eased) * 14;
        const fontSize = Math.round((el.fontSize ?? 64) * uniformScale * 1.12);

        ctx.fillStyle = el.color || '#FAFAFA';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const isMono = el.style === 'caption-mono' || fontSize < 22;
        ctx.font = isMono
          ? `500 ${Math.max(13, fontSize)}px "JetBrains Mono", monospace`
          : `800 ${Math.max(20, fontSize)}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`;

        ctx.fillText(el.text, px, py, w - 48);
        ctx.restore();
      }
    }

    // Scene timeline progress bar at bottom edge
    const pct = currentTime / totalDuration;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, h - 3, w, 3);
    ctx.fillStyle = '#818CF8';
    ctx.fillRect(0, h - 3, w * pct, 3);
  }, [movie, currentTime, totalDuration, fallbackImage, playing, targetW, targetH]);

  return (
    <div className={cn('relative overflow-hidden rounded-xl bg-[#09090B]', className)}>
      <canvas
        ref={canvasRef}
        width={canvasW}
        height={canvasH}
        className="h-full w-full object-cover block"
        aria-label="Deterministic reel video preview"
      />

      {showControls && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/65 to-transparent px-3.5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause preview' : 'Play preview'}
              className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-[#FAFAFA] hover:bg-white/20 transition-colors cursor-pointer"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setCurrentTime(0)}
              aria-label="Restart preview"
              className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/20 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <input
            type="range"
            min={0}
            max={totalDuration}
            step={0.05}
            value={currentTime}
            aria-label="Seek video preview"
            onChange={(e) => {
              setPlaying(false);
              setCurrentTime(parseFloat(e.target.value));
            }}
            className="h-1 flex-1 accent-[#6366F1] cursor-pointer"
          />

          <span className="font-mono text-[11px] tabular-nums text-[#A1A1AA] whitespace-nowrap">
            {formatDuration(currentTime)} / {formatDuration(totalDuration)}
          </span>
        </div>
      )}
    </div>
  );
}
