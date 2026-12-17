import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Film,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  GENERATED_IMAGES,
  HERO_MOVIE_DEFINITION,
  type CreditUsage,
  type InputType,
  type MovieDefinition,
  type MovieElement,
  type MovieScene,
  type PipelineStage,
} from '../../lib/mock-data';
import {
  createReelFromPrompt,
  getGalleryItemById,
  getReelById,
  planReelStoryboard,
  requestSignedUploadUrl,
  subscribeToReelPipeline,
  type StoryboardBeat,
} from '../../lib/data/reels';
import { cn } from '../../lib/utils';
import { CodeToVideoSplit } from '../../components/CodeToVideoSplit';
import { PipelineProgressRail } from '../../components/studio/PipelineProgressRail';
import { MagneticButton } from '../../components/MagneticButton';

const INPUT_TABS: Array<{ id: InputType; label: string; icon: typeof Type }> = [
  { id: 'text', label: 'Text Prompt', icon: Type },
  { id: 'image', label: 'Image Stills', icon: ImageIcon },
  { id: 'video', label: 'Video Clip', icon: Film },
];

const BACKDROP_CHOICES = [
  { label: 'Architecture', src: GENERATED_IMAGES.architecture },
  { label: 'Chronograph', src: GENERATED_IMAGES.watches },
  { label: 'Espresso', src: GENERATED_IMAGES.espresso },
  { label: 'Stage Rig', src: GENERATED_IMAGES.stage },
  { label: 'Glasshouse', src: GENERATED_IMAGES.glasshouse },
];

interface UploadedMediaItem {
  id: string;
  name: string;
  url: string;
  kind: 'image' | 'video';
}

function getSceneVisualElement(scene: MovieScene): MovieElement | undefined {
  return scene.elements.find((el) => el.type === 'image' || el.type === 'video');
}

function getSceneHeadlineElement(scene: MovieScene): MovieElement | undefined {
  return scene.elements.find((el) => el.type === 'text');
}

function getSceneVoiceElement(scene: MovieScene): MovieElement | undefined {
  return scene.elements.find((el) => el.type === 'voice');
}

export function StudioCreatePage() {
  const [searchParams] = useSearchParams();
  const { refreshCredits } = useOutletContext<{
    credits: CreditUsage;
    refreshCredits: () => void;
  }>();

  const [inputType, setInputType] = useState<InputType>(
    (searchParams.get('type') as InputType) || 'text'
  );
  const [title, setTitle] = useState('Autumn Hardware Reveal');
  const [prompt, setPrompt] = useState(
    searchParams.get('prompt') ||
      'Minimalist brushed titanium object rotating in studio light with bold kinetic specs.'
  );
  const [duration, setDuration] = useState<number>(
    Number(searchParams.get('duration')) || 15
  );
  const [tone, setTone] = useState(searchParams.get('tone') || 'Editorial Precision');
  const [backdrop, setBackdrop] = useState(GENERATED_IMAGES.watches);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaItem[]>([]);
  const [uploadStatus, setUploadStatus] = useState('');

  const [movie, setMovie] = useState<MovieDefinition>(HERO_MOVIE_DEFINITION);
  const [storyboardBeats, setStoryboardBeats] = useState<StoryboardBeat[]>([]);
  const [storyboardSource, setStoryboardSource] = useState<'groq' | 'template' | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [useCustomStoryboard, setUseCustomStoryboard] = useState(false);

  const [stage, setStage] = useState<PipelineStage>('ready_to_publish');
  const [pct, setPct] = useState(100);
  const [isCompiling, setIsCompiling] = useState(false);
  const [pipelineError, setPipelineError] = useState('');
  const [createdReelId, setCreatedReelId] = useState<string | null>(null);
  const [renderUrl, setRenderUrl] = useState<string | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      unsubRef.current?.();
    };
  }, []);

  useEffect(() => {
    const remixId = searchParams.get('remix');
    if (!remixId) return;
    getGalleryItemById(remixId).then((gal) => {
      if (gal) {
        setTitle(`${gal.title} (Remix)`);
        setPrompt(gal.script);
        setInputType(gal.input_type);
        setDuration(gal.duration_sec);
        setBackdrop(gal.thumbnail_url);
        setMovie(gal.movie_definition);
        setUseCustomStoryboard(true);
        return;
      }
      getReelById(remixId).then((r) => {
        if (r) {
          setTitle(`${r.title} (Remix)`);
          setPrompt(r.prompt);
          setInputType(r.input_type);
          setDuration(r.duration_sec);
          setBackdrop(r.thumbnail_url);
          setMovie(r.movie_definition);
          setUseCustomStoryboard(true);
        }
      });
    });
  }, [searchParams]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (files.length === 0) return;

    setUploadStatus(`Uploading ${files.length} asset${files.length > 1 ? 's' : ''}...`);
    const nextAdded: UploadedMediaItem[] = [];

    try {
      for (const file of files) {
        const signed = await requestSignedUploadUrl(
          file.name,
          file.type || 'application/octet-stream'
        );
        if (signed.signed_url) {
          const putRes = await fetch(signed.signed_url, {
            method: 'PUT',
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
            body: file,
          });
          if (!putRes.ok) {
            throw new Error(`Upload failed for ${file.name} (${putRes.status})`);
          }
        }
        const kind: 'image' | 'video' =
          file.type.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(file.name)
            ? 'video'
            : 'image';
        nextAdded.push({
          id: `${Date.now()}_${file.name}`,
          name: file.name,
          url: signed.public_url,
          kind,
        });
      }

      setUploadedMedia((prev) => [...prev, ...nextAdded].slice(0, 8));
      const firstImage = nextAdded.find((item) => item.kind === 'image');
      if (firstImage) {
        setBackdrop(firstImage.url);
      } else if (nextAdded[0]) {
        setBackdrop(nextAdded[0].url);
      }
      setUploadStatus(
        `Ready: ${nextAdded.map((f) => f.name).join(', ')} (${nextAdded.length} added to scene tray)`
      );
    } catch (err) {
      setUploadStatus(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      e.target.value = '';
    }
  };

  const removeUploadedItem = (id: string) => {
    setUploadedMedia((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDraftStoryboard = async () => {
    if (!prompt.trim() || isDrafting || isCompiling) return;
    setPipelineError('');
    setIsDrafting(true);

    try {
      const mediaUrls = uploadedMedia.map((u) => u.url);
      if (mediaUrls.length === 0 && inputType !== 'text') {
        mediaUrls.push(backdrop);
      }
      const planned = await planReelStoryboard({
        title,
        prompt,
        input_type: inputType,
        duration_sec: duration,
        tone,
        media_urls: mediaUrls,
      });

      setMovie(planned.movie_definition);
      setStoryboardBeats(planned.storyboard);
      setStoryboardSource(planned.source);
      setUseCustomStoryboard(true);
      const firstImg = planned.storyboard.find(
        (b) => b.media_url && !/\.(mp4|mov|webm)(\?|$)/i.test(b.media_url)
      )?.media_url;
      if (firstImg) setBackdrop(firstImg);
    } catch (err) {
      setPipelineError(
        err instanceof Error ? err.message : 'Could not draft free storyboard.'
      );
    } finally {
      setIsDrafting(false);
    }
  };

  const updateScene = (index: number, updater: (scene: MovieScene) => MovieScene) => {
    setUseCustomStoryboard(true);
    setMovie((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc, i) => (i === index ? updater(sc) : sc)),
    }));
  };

  const updateSceneHeadline = (index: number, nextText: string) => {
    updateScene(index, (sc) => {
      const hasText = sc.elements.some((el) => el.type === 'text');
      const nextElements: MovieElement[] = hasText
        ? sc.elements.map((el) => (el.type === 'text' ? { ...el, text: nextText } : el))
        : [
            ...sc.elements,
            {
              type: 'text',
              text: nextText,
              position: { x: 540, y: 860 },
              fontSize: 64,
              color: '#FAFAFA',
              start: 0.25,
              duration: Math.max(1.8, (sc.duration || 4) - 0.4),
            },
          ];
      return { ...sc, elements: nextElements };
    });
  };

  const updateSceneNarration = (index: number, nextNarration: string) => {
    updateScene(index, (sc) => {
      const hasVoice = sc.elements.some((el) => el.type === 'voice');
      const nextElements: MovieElement[] = hasVoice
        ? sc.elements.map((el) =>
            el.type === 'voice' ? { ...el, text: nextNarration } : el
          )
        : [
            ...sc.elements,
            {
              type: 'voice',
              text: nextNarration,
              voice: 'en-US-EmmaMultilingualNeural',
            },
          ];
      return { ...sc, elements: nextElements };
    });
  };

  const updateSceneMedia = (index: number, nextUrl: string) => {
    const clean = nextUrl.trim();
    const isVideo = /\.(mp4|mov|webm)(\?|$)/i.test(clean);
    updateScene(index, (sc) => {
      const hasVisual = sc.elements.some(
        (el) => el.type === 'image' || el.type === 'video'
      );
      const nextElements: MovieElement[] = hasVisual
        ? sc.elements.map((el) => {
            if (el.type !== 'image' && el.type !== 'video') return el;
            return isVideo
              ? { type: 'video', src: clean, resize: 'cover' }
              : {
                  type: 'image',
                  src: clean,
                  resize: 'cover',
                  zoom: el.zoom ?? 2,
                  animation: el.animation || 'ken-burns-in',
                };
          })
        : [
            isVideo
              ? { type: 'video', src: clean, resize: 'cover' }
              : {
                  type: 'image',
                  src: clean,
                  resize: 'cover',
                  zoom: 2,
                  animation: 'ken-burns-in',
                },
            ...sc.elements,
          ];
      return { ...sc, elements: nextElements };
    });
  };

  const updateSceneMotion = (index: number, animation: 'ken-burns-in' | 'zoom-out') => {
    updateScene(index, (sc) => ({
      ...sc,
      elements: sc.elements.map((el) =>
        el.type === 'image'
          ? { ...el, animation, zoom: animation === 'zoom-out' ? -2 : 3 }
          : el
      ),
    }));
  };

  const updateSceneDuration = (index: number, nextDur: number) => {
    const clamped = Math.min(20, Math.max(2, nextDur));
    updateScene(index, (sc) => ({
      ...sc,
      duration: clamped,
      elements: sc.elements.map((el) =>
        el.type === 'text'
          ? { ...el, duration: Math.max(1.5, clamped - 0.5) }
          : el
      ),
    }));
  };

  const addScene = () => {
    if (movie.scenes.length >= 8) return;
    setUseCustomStoryboard(true);
    const idx = movie.scenes.length;
    const defaultMedia =
      uploadedMedia[idx % Math.max(1, uploadedMedia.length)]?.url ||
      BACKDROP_CHOICES[idx % BACKDROP_CHOICES.length].src;

    const newScene: MovieScene = {
      id: `scene_0${idx + 1}`,
      comment: 'custom beat',
      background_color: idx % 2 === 0 ? '#050505' : '#0B0B0D',
      duration: 4,
      elements: [
        /\.(mp4|mov|webm)(\?|$)/i.test(defaultMedia)
          ? { type: 'video', src: defaultMedia, resize: 'cover' }
          : {
              type: 'image',
              src: defaultMedia,
              resize: 'cover',
              zoom: 2,
              animation: idx % 2 === 0 ? 'ken-burns-in' : 'zoom-out',
            },
        {
          type: 'voice',
          text: prompt,
          voice: 'en-US-EmmaMultilingualNeural',
        },
        {
          type: 'text',
          text: `BEAT 0${idx + 1}`,
          position: { x: 540, y: 860 },
          fontSize: 64,
          color: '#FAFAFA',
          start: 0.25,
          duration: 3.5,
        },
      ],
    };

    setMovie((prev) => ({
      ...prev,
      scenes: [...prev.scenes, newScene],
    }));
  };

  const removeScene = (index: number) => {
    if (movie.scenes.length <= 1) return;
    setUseCustomStoryboard(true);
    setMovie((prev) => ({
      ...prev,
      scenes: prev.scenes.filter((_, i) => i !== index),
    }));
  };

  const handleCompile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCompiling) return;

    setPipelineError('');
    setIsCompiling(true);
    setCreatedReelId(null);
    setRenderUrl(null);
    setStage('script');
    setPct(8);

    const mediaUrls = uploadedMedia.map((u) => u.url);
    const totalSceneDuration = useCustomStoryboard
      ? Math.max(6, Math.round(movie.scenes.reduce((a, s) => a + (Number(s.duration) || 4), 0)))
      : duration;

    try {
      const created = await createReelFromPrompt({
        title,
        prompt,
        input_type: inputType,
        duration_sec: totalSceneDuration,
        tone,
        thumbnail_url: mediaUrls[0] || backdrop,
        source_media_urls: mediaUrls,
        custom_movie_definition: useCustomStoryboard ? movie : undefined,
      });

      setCreatedReelId(created.id);
      setMovie(created.movie_definition);
      if (created.render_url) setRenderUrl(created.render_url);

      unsubRef.current?.();
      unsubRef.current = subscribeToReelPipeline(created.id, 'usr_demo_maya', (evt) => {
        setStage(evt.stage);
        setPct(evt.pct);
        if (evt.render_url) {
          setRenderUrl(evt.render_url);
        }
        if (evt.movie_definition) {
          setMovie(evt.movie_definition);
        }
        if (evt.stage === 'ready_to_publish' || evt.stage === 'ready') {
          setIsCompiling(false);
          refreshCredits();
        } else if (evt.stage === 'failed') {
          setIsCompiling(false);
          setPipelineError(evt.error || 'Render failed. Inspect Activity tab for details.');
        }
      });
    } catch (err) {
      setIsCompiling(false);
      setStage('failed');
      setPipelineError(err instanceof Error ? err.message : 'Failed to start generation pipeline.');
    }
  };

  const availableMediaPool = [
    ...uploadedMedia.map((u) => ({ label: `Uploaded: ${u.name}`, url: u.url })),
    ...BACKDROP_CHOICES.map((b) => ({ label: `Studio: ${b.label}`, url: b.src })),
  ];

  const storyboardTotalSec = Math.round(
    movie.scenes.reduce((acc, s) => acc + (Number(s.duration) || 4), 0) * 10
  ) / 10;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
            Reel Generator
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Draft free multi-scene storyboards matched with open stock photography or your uploaded clips before rendering MP4.
          </p>
        </div>

        {createdReelId && !isCompiling && !pipelineError && (
          <Link
            to={`/studio/reels/${createdReelId}`}
            className="rounded-lg border border-[#22C55E]/50 bg-[#22C55E]/10 px-4 py-2 text-xs font-semibold text-[#22C55E] whitespace-nowrap"
          >
            Ready to Publish · Inspect Reel →
          </Link>
        )}
      </div>

      <form
        onSubmit={handleCompile}
        className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Input type"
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
                    'inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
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

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Duration"
              value={duration}
              onChange={(e) => {
                setDuration(Number(e.target.value));
                setUseCustomStoryboard(false);
              }}
              className="rounded-lg border border-white/[0.09] bg-[#050505] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            >
              <option value={12}>12s · 12 credits</option>
              <option value={15}>15s · 15 credits</option>
              <option value={30}>30s · 30 credits</option>
              <option value={60}>60s · 60 credits</option>
            </select>

            <select
              aria-label="Tone preset"
              value={tone}
              onChange={(e) => {
                setTone(e.target.value);
                setUseCustomStoryboard(false);
              }}
              className="rounded-lg border border-white/[0.09] bg-[#050505] px-3 py-2 text-xs text-[#FAFAFA]"
            >
              <option value="Editorial Precision">Editorial Precision</option>
              <option value="Calm Editorial">Calm Editorial</option>
              <option value="Documentary">Documentary</option>
              <option value="High-Contrast Minimal">High-Contrast Minimal</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-1.5">
            <label htmlFor="create-title" className="text-xs font-medium text-[#A1A1AA]">
              Reel title
            </label>
            <input
              id="create-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-white/[0.09] bg-[#050505] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4FF38]/60 focus:outline-none"
            />
          </div>
          <div className="lg:col-span-8 space-y-1.5">
            <label htmlFor="create-prompt" className="text-xs font-medium text-[#A1A1AA]">
              Creative brief / visual prompt
            </label>
            <input
              id="create-prompt"
              type="text"
              required
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setUseCustomStoryboard(false);
              }}
              className="w-full rounded-lg border border-white/[0.09] bg-[#050505] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4FF38]/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#A1A1AA]">Fallback / Tray:</span>
            {BACKDROP_CHOICES.map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => setBackdrop(b.src)}
                className={cn(
                  'rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer',
                  backdrop === b.src
                    ? 'border-[#D4FF38] bg-[#D4FF38]/15 text-[#FAFAFA]'
                    : 'border-white/[0.09] bg-[#050505] text-[#A1A1AA] hover:text-[#FAFAFA]'
                )}
              >
                {b.label}
              </button>
            ))}

            <label className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.14] bg-[#121216] px-2.5 py-1 text-xs text-[#FAFAFA] cursor-pointer hover:border-[#D4FF38]/50">
              <Upload className="h-3 w-3" />
              <span>Upload clips / frames</span>
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDraftStoryboard}
              disabled={isDrafting || isCompiling || !prompt.trim()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.14] bg-[#121216] px-4 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#D4FF38]/60 hover:text-[#D4FF38] disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className={cn('h-3.5 w-3.5', isDrafting && 'animate-pulse text-[#D4FF38]')} />
              <span>{isDrafting ? 'Directing Scenes...' : 'Draft Storyboard (0 cr)'}</span>
            </button>

            <MagneticButton type="submit" disabled={isCompiling} className="px-6 py-2.5">
              {isCompiling
                ? `Streaming Pipeline (${pct}%)`
                : `Compile & Render (${useCustomStoryboard ? storyboardTotalSec : duration} cr)`}
            </MagneticButton>
          </div>
        </div>

        {uploadedMedia.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3">
            <span className="font-mono text-[11px] text-[#71717A]">
              MEDIA TRAY ({uploadedMedia.length}):
            </span>
            {uploadedMedia.map((item, idx) => (
              <div
                key={item.id}
                className="inline-flex items-center gap-2 rounded-md border border-white/[0.1] bg-[#050505] px-2.5 py-1 text-xs text-[#FAFAFA]"
              >
                <span className="font-mono text-[10px] text-[#D4FF38]">0{idx + 1}</span>
                <span className="max-w-[140px] truncate">{item.name}</span>
                <button
                  type="button"
                  onClick={() => removeUploadedItem(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="text-[#71717A] hover:text-[#EF4444] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {uploadStatus && <p className="font-mono text-xs text-[#A1A1AA]">{uploadStatus}</p>}
        {pipelineError && (
          <p role="alert" className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2 text-xs text-[#EF4444]">
            {pipelineError}
          </p>
        )}
      </form>

      {/* Pre-render Scene Storyboard Editor (Free, synced live to JSON + Preview Canvas) */}
      <section className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                Scene Storyboard
              </h2>
              <span className="rounded border border-white/[0.09] bg-[#121216] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#D4FF38]">
                {movie.scenes.length} SCENES · {storyboardTotalSec}S
              </span>
              {storyboardSource && (
                <span className="font-mono text-[11px] text-[#71717A]">
                  directed via {storyboardSource === 'groq' ? 'Groq' : 'structured planner'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#71717A]">
              Edit headlines, voiceover lines, pacing, or swap visual footage per cut before consuming render credits.
            </p>
          </div>

          <button
            type="button"
            onClick={addScene}
            disabled={movie.scenes.length >= 8}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#121216] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-white/25 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Scene</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {movie.scenes.map((scene, idx) => {
            const visual = getSceneVisualElement(scene);
            const headline = getSceneHeadlineElement(scene);
            const voice = getSceneVoiceElement(scene);
            const beatInfo = storyboardBeats[idx];
            const mediaUrl = visual?.src || backdrop;
            const isVideo = /\.(mp4|mov|webm)(\?|$)/i.test(mediaUrl);

            return (
              <div
                key={`${scene.id}_${idx}`}
                className="flex flex-col justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#050505] p-3.5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#D4FF38]">
                        SCENE 0{idx + 1}
                      </span>
                      {beatInfo?.media_source && (
                        <span className="rounded bg-[#121216] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                          {beatInfo.media_source}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="sr-only" htmlFor={`scene-dur-${idx}`}>
                        Scene duration
                      </label>
                      <input
                        id={`scene-dur-${idx}`}
                        type="number"
                        min={2}
                        max={20}
                        step={0.5}
                        value={scene.duration || 4}
                        onChange={(e) => updateSceneDuration(idx, parseFloat(e.target.value) || 4)}
                        className="w-14 rounded border border-white/[0.09] bg-[#0B0B0D] px-1.5 py-0.5 text-right font-mono text-[11px] text-[#FAFAFA]"
                      />
                      <span className="font-mono text-[11px] text-[#71717A]">s</span>
                      {movie.scenes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeScene(idx)}
                          aria-label={`Remove scene ${idx + 1}`}
                          className="text-[#71717A] hover:text-[#EF4444] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Scene Visual Frame Preview */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md border border-white/[0.07] bg-[#0B0B0D]">
                    {isVideo ? (
                      <video
                        src={mediaUrl}
                        muted
                        playsInline
                        loop
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={mediaUrl}
                        alt={headline?.text || `Scene ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050505]/90 via-[#050505]/40 to-transparent px-2.5 py-1.5">
                      <p className="truncate font-display text-xs font-bold tracking-wide text-[#FAFAFA]">
                        {headline?.text || `BEAT 0${idx + 1}`}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A] mb-1">
                        On-screen Headline
                      </label>
                      <input
                        type="text"
                        value={headline?.text || ''}
                        onChange={(e) => updateSceneHeadline(idx, e.target.value)}
                        placeholder="SHORT CALLOUT"
                        className="w-full rounded border border-white/[0.08] bg-[#0B0B0D] px-2.5 py-1.5 text-xs font-semibold text-[#FAFAFA] focus:border-[#D4FF38]/50 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A] mb-1">
                        Voiceover Narration
                      </label>
                      <textarea
                        rows={2}
                        value={voice?.text || ''}
                        onChange={(e) => updateSceneNarration(idx, e.target.value)}
                        placeholder="Spoken narration for this scene..."
                        className="w-full resize-none rounded border border-white/[0.08] bg-[#0B0B0D] px-2.5 py-1.5 text-xs text-[#A1A1AA] focus:border-[#D4FF38]/50 focus:text-[#FAFAFA] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A] mb-1">
                          Media Source
                        </label>
                        <select
                          aria-label={`Scene ${idx + 1} media preset`}
                          value={
                            availableMediaPool.some((p) => p.url === mediaUrl) ? mediaUrl : '__custom__'
                          }
                          onChange={(e) => {
                            if (e.target.value !== '__custom__') {
                              updateSceneMedia(idx, e.target.value);
                            }
                          }}
                          className="w-full rounded border border-white/[0.08] bg-[#0B0B0D] px-2 py-1.5 text-[11px] text-[#FAFAFA]"
                        >
                          {!availableMediaPool.some((p) => p.url === mediaUrl) && (
                            <option value="__custom__">
                              {beatInfo?.media_source
                                ? `Matched (${beatInfo.media_source})`
                                : 'Custom URL'}
                            </option>
                          )}
                          {availableMediaPool.map((item) => (
                            <option key={`${item.label}_${item.url}`} value={item.url}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A] mb-1">
                          Motion
                        </label>
                        <select
                          aria-label={`Scene ${idx + 1} motion`}
                          value={visual?.animation === 'zoom-out' ? 'zoom-out' : 'ken-burns-in'}
                          onChange={(e) =>
                            updateSceneMotion(
                              idx,
                              e.target.value === 'zoom-out' ? 'zoom-out' : 'ken-burns-in'
                            )
                          }
                          className="w-full rounded border border-white/[0.08] bg-[#0B0B0D] px-2 py-1.5 text-[11px] text-[#FAFAFA]"
                        >
                          <option value="ken-burns-in">Zoom In</option>
                          <option value="zoom-out">Zoom Out</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={mediaUrl}
                        onChange={(e) => updateSceneMedia(idx, e.target.value)}
                        placeholder="https://... or /src/assets/... image or mp4 URL"
                        aria-label={`Scene ${idx + 1} custom media URL`}
                        className="w-full rounded border border-white/[0.07] bg-[#0B0B0D] px-2.5 py-1 font-mono text-[10px] text-[#71717A] focus:border-[#D4FF38]/50 focus:text-[#FAFAFA] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <CodeToVideoSplit
        movie={movie}
        fallbackImage={backdrop}
        renderUrl={renderUrl}
        mode="live-stream"
        editable
        onMovieChange={(next) => {
          setMovie(next);
          setUseCustomStoryboard(true);
        }}
        streamProgress={pct}
      />

      <PipelineProgressRail stage={stage} pct={pct} />
    </div>
  );
}
