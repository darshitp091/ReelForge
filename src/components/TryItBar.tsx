import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Image as ImageIcon, Type, ArrowRight, Play, Sparkles } from 'lucide-react';
import {
  GENERATED_IMAGES,
  HERO_MOVIE_DEFINITION,
  type InputType,
  type MovieDefinition,
} from '../lib/mock-data';
import { createReelFromPrompt, subscribeToReelPipeline } from '../lib/data/reels';
import { cn } from '../lib/utils';
import { MagneticButton } from './MagneticButton';
import { CodeToVideoSplit } from './CodeToVideoSplit';

const INPUT_TABS: Array<{ id: InputType; label: string; icon: typeof Type }> = [
  { id: 'text', label: 'Text', icon: Type },
  { id: 'image', label: 'Image', icon: ImageIcon },
  { id: 'video', label: 'Video', icon: Film },
];

const QUICK_PRESETS: Array<{ label: string; inputType: InputType; prompt: string; duration: number }> = [
  {
    label: 'Matte Watch Macro',
    inputType: 'image',
    prompt: 'Matte black mechanical watch under rim light with 3 crisp engineering callouts.',
    duration: 12,
  },
  {
    label: 'Concrete Villa Tour',
    inputType: 'text',
    prompt: 'Brutalist concrete courtyard at twilight with architectural typography pacing.',
    duration: 15,
  },
  {
    label: 'Espresso Extraction',
    inputType: 'video',
    prompt: 'Slow-motion espresso extraction cut to 60 fps beat markers and origin titles.',
    duration: 10,
  },
];

interface TryItBarProps {
  embedded?: boolean;
}

export function TryItBar({ embedded = false }: TryItBarProps) {
  const [inputType, setInputType] = useState<InputType>('text');
  const [prompt, setPrompt] = useState(
    'Minimalist matte black headphones rotating under studio rim light with 3 crisp spec callouts.'
  );
  const [duration, setDuration] = useState<number>(15);
  const [generating, setGenerating] = useState(false);
  const [streamProgress, setStreamProgress] = useState(100);
  const [trialUsed, setTrialUsed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [generatedMovie, setGeneratedMovie] = useState<MovieDefinition | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || generating) return;

    setErrorMsg('');
    setGenerating(true);
    setStreamProgress(10);

    try {
      const clamped = Math.min(15, Math.max(6, duration));
      const created = await createReelFromPrompt({
        title: prompt.split(' ').slice(0, 4).join(' '),
        prompt,
        input_type: inputType,
        duration_sec: clamped,
        tone: 'Editorial Precision',
        anonymousTrial: true,
      });

      setGeneratedMovie(created.movie_definition);
      unsubRef.current?.();
      unsubRef.current = subscribeToReelPipeline(created.id, null, (evt) => {
        setStreamProgress(evt.pct);
        if (evt.movie_definition) {
          setGeneratedMovie(evt.movie_definition);
        }
        if (evt.stage === 'ready_to_publish' || evt.stage === 'ready') {
          setGenerating(false);
          setTrialUsed(true);
        } else if (evt.stage === 'failed') {
          setGenerating(false);
          setErrorMsg(evt.error || 'Trial pipeline failed.');
        }
      });
    } catch (err) {
      setGenerating(false);
      setTrialUsed(true);
      setErrorMsg(err instanceof Error ? err.message : 'Trial limit reached.');
    }
  };

  const activeMovie = generatedMovie ?? HERO_MOVIE_DEFINITION;
  const activeMode = generatedMovie ? 'live-stream' : 'hero-autotype';

  const workbench = (
    <div className="space-y-6">
      {/* Flow / Runway style docked director console */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-white/[0.11] bg-[#0B0B0D]/95 p-4 sm:p-5 shadow-2xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Input source type"
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#050505] p-1"
            >
              {INPUT_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = inputType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setInputType(tab.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      active
                        ? 'bg-[#FAFAFA] text-[#050505]'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-1.5 pl-2">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setInputType(preset.inputType);
                    setPrompt(preset.prompt);
                    setDuration(preset.duration);
                  }}
                  className="rounded-md border border-white/[0.08] bg-[#121216] px-2.5 py-1.5 text-[11px] font-medium text-[#A1A1AA] hover:border-white/25 hover:text-[#FAFAFA] transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="trial-duration" className="text-xs text-[#71717A] whitespace-nowrap">
              Duration
            </label>
            <select
              id="trial-duration"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="rounded-lg border border-white/[0.09] bg-[#050505] px-2.5 py-1.5 font-mono text-xs text-[#FAFAFA] tabular-nums"
            >
              <option value={8}>8s Cut</option>
              <option value={12}>12s Teaser</option>
              <option value={15}>15s Trial</option>
            </select>
            <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-[#71717A]">
              {trialUsed ? '1/1 used' : '1 free 15s cut'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              inputType === 'text'
                ? 'Direct your reel scene by scene — pacing, lighting, typography callouts...'
                : inputType === 'image'
                  ? 'Describe camera motion and captions for your product stills...'
                  : 'Describe how to trim, beat-sync, and title your uploaded clip...'
            }
            aria-label="Reel concept prompt"
            className="flex-1 rounded-xl border border-white/[0.09] bg-[#050505] px-4 py-3 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#D4FF38]/60 focus:outline-none"
          />
          <MagneticButton type="submit" disabled={generating} className="px-6 py-3 shrink-0">
            {generating ? (
              <>
                <Sparkles className="h-4 w-4 animate-pulse" />
                <span className="font-mono tabular-nums">Compiling {streamProgress}%</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Compile 15s Cut</span>
              </>
            )}
          </MagneticButton>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs text-[#F59E0B]">
            {errorMsg}
          </p>
        )}

        {trialUsed && !generating && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3 text-xs text-[#A1A1AA]">
            <span>
              Guest cut compiled via live JSON2Video compiler. Unlock 60s exports in Studio.
            </span>
            <Link
              to="/studio/create"
              className="inline-flex items-center gap-1 font-semibold text-[#D4FF38] hover:underline"
            >
              <span>Open Studio Generator</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </form>

      <CodeToVideoSplit
        movie={activeMovie}
        fallbackImage={
          generatedMovie
            ? inputType === 'image'
              ? GENERATED_IMAGES.watches
              : inputType === 'video'
                ? GENERATED_IMAGES.architecture
                : GENERATED_IMAGES.stage
            : GENERATED_IMAGES.architecture
        }
        mode={activeMode}
        streamProgress={streamProgress}
      />
    </div>
  );

  if (embedded) {
    return workbench;
  }

  return (
    <section
      aria-labelledby="try-it-heading"
      className="bg-[#050505] py-20 lg:py-28 border-b border-white/[0.08]"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-3 max-w-2xl">
            <h2
              id="try-it-heading"
              className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl [text-wrap:balance]"
            >
              Test the JSON compiler right now.
            </h2>
            <p className="text-sm text-[#A1A1AA]">
              Compile a 15-second vertical cut directly in the browser via our live pipeline.
            </p>
          </div>
        </div>
        {workbench}
      </div>
    </section>
  );
}
