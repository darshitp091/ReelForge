import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  Film,
  Image as ImageIcon,
  Maximize2,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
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
  getVideoModels,
  planReelStoryboard,
  requestSignedUploadUrl,
  subscribeToReelPipeline,
  type StoryboardBeat,
  type VideoModelSpec,
} from '../../lib/data/reels';
import { cn } from '../../lib/utils';
import { CodeToVideoSplit } from '../../components/CodeToVideoSplit';
import { PipelineProgressRail } from '../../components/studio/PipelineProgressRail';
import { MagneticButton } from '../../components/MagneticButton';

const INPUT_TABS: Array<{ id: InputType; label: string; icon: typeof Type }> = [
  { id: 'text', label: 'Text to Video', icon: Type },
  { id: 'image', label: 'Image Stills', icon: ImageIcon },
  { id: 'video', label: 'Video Clip', icon: Film },
];

const ASPECT_PRESETS: Array<{
  id: string;
  label: string;
  tag: string;
  width: number;
  height: number;
}> = [
  { id: '9:16', label: '9:16', tag: 'Vertical', width: 1080, height: 1920 },
  { id: '16:9', label: '16:9', tag: 'Widescreen', width: 1920, height: 1080 },
  { id: '1:1', label: '1:1', tag: 'Square', width: 1080, height: 1080 },
  { id: '4:5', label: '4:5', tag: 'Portrait', width: 1080, height: 1350 },
  { id: '4:3', label: '4:3', tag: 'Classic', width: 1440, height: 1080 },
];

const PROMPT_MODIFIERS = [
  { label: 'Cinematic Rim Light', phrase: 'cinematic rim lighting, volumetric shadows' },
  { label: '35mm Anamorphic', phrase: 'shot on 35mm anamorphic lens, subtle film grain' },
  { label: 'Macro Slow-Mo', phrase: 'macro close-up, smooth 60fps slow-motion tracking' },
  { label: 'Architectural Minimal', phrase: 'brutalist architectural framing, crisp clean lines' },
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

function snapInferenceResolution(
  targetWidth: number,
  targetHeight: number,
  model?: VideoModelSpec
): { width: number; height: number } {
  const step = Math.max(16, model?.limits?.dimension_multiple ?? 64);
  const minW = model?.limits?.min_width ?? 512;
  const maxW = model?.limits?.max_width ?? 1344;
  const minH = model?.limits?.min_height ?? 512;
  const maxH = model?.limits?.max_height ?? 1344;
  const maxPixels = model?.limits?.max_pixels ?? 1032192;
  const maxRatio = model?.limits?.max_ratio ?? 2;

  const desiredAspect = targetWidth / Math.max(1, targetHeight);
  let best: { width: number; height: number; score: number } | null = null;

  for (let w = minW; w <= maxW; w += step) {
    for (let h = minH; h <= maxH; h += step) {
      if (w * h > maxPixels) continue;
      const ratio = w / h;
      if (ratio > maxRatio || 1 / ratio > maxRatio) continue;
      const aspectErr = Math.abs(Math.log(ratio / desiredAspect));
      const areaBias = (w * h) / maxPixels;
      const score = aspectErr * 10 - areaBias * 0.25;
      if (!best || score < best.score) {
        best = { width: w, height: h, score };
      }
    }
  }

  return best
    ? { width: best.width, height: best.height }
    : { width: 576, height: 1024 };
}

function scaleMovieDimensions(
  prev: MovieDefinition,
  width: number,
  height: number,
  aspectRatio: string,
  modelSlug?: string
): MovieDefinition {
  const oldW = prev.width || 1080;
  const oldH = prev.height || 1920;
  const ratioX = width / oldW;
  const ratioY = height / oldH;
  const minDimRatio = Math.min(width, height) / Math.min(oldW, oldH);

  return {
    ...prev,
    resolution: width === 1080 && height === 1920 ? '1080p' : 'custom',
    width,
    height,
    aspect_ratio: aspectRatio,
    ...(modelSlug ? { model: modelSlug } : {}),
    scenes: prev.scenes.map((sc) => ({
      ...sc,
      elements: sc.elements.map((el) => {
        if (el.type !== 'text') return el;
        const nextFontSize = Math.max(
          28,
          Math.min(110, Math.round((el.fontSize || 64) * minDimRatio))
        );
        return {
          ...el,
          fontSize: nextFontSize,
          position: el.position
            ? {
                x: Math.round(el.position.x * ratioX),
                y: Math.round(el.position.y * ratioY),
              }
            : { x: Math.round(width / 2), y: Math.round(height * 0.48) },
        };
      }),
    })),
  };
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
  const [negativePrompt, setNegativePrompt] = useState(
    'blurry, watermark, distorted hands, low-res artifacts, flicker'
  );
  const [showAdvancedPrompt, setShowAdvancedPrompt] = useState(false);

  const [models, setModels] = useState<VideoModelSpec[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('Ltx2_5_22B_Dist_INT8');
  const [aspectRatio, setAspectRatio] = useState<string>('9:16');
  const [width, setWidth] = useState<number>(1080);
  const [height, setHeight] = useState<number>(1920);
  const [customSizeOpen, setCustomSizeOpen] = useState<boolean>(false);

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
    let active = true;
    getVideoModels().then((list) => {
      if (!active || list.length === 0) return;
      setModels(list);
      setSelectedModel((prev) =>
        list.some((m) => m.slug === prev) ? prev : list[0].slug
      );
    });
    return () => {
      active = false;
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
        if (gal.movie_definition.width && gal.movie_definition.height) {
          setWidth(gal.movie_definition.width);
          setHeight(gal.movie_definition.height);
          setAspectRatio(gal.aspect_ratio || gal.movie_definition.aspect_ratio || '9:16');
        }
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
          if (r.movie_definition.width && r.movie_definition.height) {
            setWidth(r.movie_definition.width);
            setHeight(r.movie_definition.height);
            setAspectRatio(r.aspect_ratio || r.movie_definition.aspect_ratio || '9:16');
          }
          setUseCustomStoryboard(true);
        }
      });
    });
  }, [searchParams]);

  const activeModelObj = useMemo(
    () => models.find((m) => m.slug === selectedModel),
    [models, selectedModel]
  );

  const inferenceResolution = useMemo(
    () => snapInferenceResolution(width, height, activeModelObj),
    [width, height, activeModelObj]
  );

  const handleAspectSelect = (preset: (typeof ASPECT_PRESETS)[number]) => {
    setAspectRatio(preset.id);
    setWidth(preset.width);
    setHeight(preset.height);
    setCustomSizeOpen(false);
    setMovie((prev) =>
      scaleMovieDimensions(prev, preset.width, preset.height, preset.id, selectedModel)
    );
  };

  const handleCustomDimensionChange = (nextW: number, nextH: number) => {
    const safeW = Math.min(2160, Math.max(320, Math.round(nextW || 1080)));
    const safeH = Math.min(2160, Math.max(320, Math.round(nextH || 1080)));
    const matchedPreset = ASPECT_PRESETS.find(
      (p) => Math.abs(p.width / p.height - safeW / safeH) < 0.02
    );
    const nextRatio = matchedPreset ? matchedPreset.id : `${safeW}:${safeH}`;
    setWidth(safeW);
    setHeight(safeH);
    setAspectRatio(nextRatio);
    setMovie((prev) => scaleMovieDimensions(prev, safeW, safeH, nextRatio, selectedModel));
  };

  const handleModelChange = (slug: string) => {
    setSelectedModel(slug);
    setMovie((prev) => ({ ...prev, model: slug }));
  };

  const appendPromptModifier = (phrase: string) => {
    if (prompt.toLowerCase().includes(phrase.toLowerCase())) return;
    const trimmed = prompt.trim().replace(/[.,]+$/, '');
    setPrompt(trimmed ? `${trimmed}, ${phrase}.` : phrase);
    setUseCustomStoryboard(false);
  };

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
        `Ready: ${nextAdded.map((f) => f.name).join(', ')} (${nextAdded.length} added to media tray)`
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
        width,
        height,
        aspect_ratio: aspectRatio,
        model: selectedModel,
        negative_prompt: negativePrompt,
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
      const fontSize = Math.max(28, Math.round(Math.min(width, height) * 0.062));
      const nextElements: MovieElement[] = hasText
        ? sc.elements.map((el) => (el.type === 'text' ? { ...el, text: nextText } : el))
        : [
            ...sc.elements,
            {
              type: 'text',
              text: nextText,
              position: { x: Math.round(width / 2), y: Math.round(height * 0.48) },
              fontSize,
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
      background_color: idx % 2 === 0 ? '#09090B' : '#101015',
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
          position: { x: Math.round(width / 2), y: Math.round(height * 0.48) },
          fontSize: Math.max(28, Math.round(Math.min(width, height) * 0.062)),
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
        width,
        height,
        aspect_ratio: aspectRatio,
        model: selectedModel,
        negative_prompt: negativePrompt.trim() || undefined,
        thumbnail_url: mediaUrls[0] || backdrop,
        source_media_urls: mediaUrls,
        custom_movie_definition: useCustomStoryboard
          ? {
              ...movie,
              width,
              height,
              aspect_ratio: aspectRatio,
              resolution: width === 1080 && height === 1920 ? '1080p' : 'custom',
              model: selectedModel,
            }
          : undefined,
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

  const storyboardTotalSec =
    Math.round(movie.scenes.reduce((acc, s) => acc + (Number(s.duration) || 4), 0) * 10) / 10;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs text-[#818CF8]">
            <span>AI Video Playground</span>
            <span className="text-[#52525B]">·</span>
            <span className="tabular-nums">
              {width}×{height} ({aspectRatio})
            </span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
            Video Generator
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Configure your deAPI model, custom aspect ratio or pixel dimensions, and multi-scene prompt before rendering MP4.
          </p>
        </div>

        {createdReelId && !isCompiling && !pipelineError && (
          <Link
            to={`/studio/reels/${createdReelId}`}
            className="rounded-lg border border-[#10B981]/50 bg-[#10B981]/10 px-4 py-2 text-xs font-semibold text-[#10B981] whitespace-nowrap shrink-0"
          >
            Ready to Publish · Inspect Reel →
          </Link>
        )}
      </div>

      {/* Main deapi.ai Playground Split: Left Parameter & Prompt Workbench + Right Live Output */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleCompile}
          className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#101015] p-5 space-y-5"
        >
          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Input mode"
            className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1"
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
                    'inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                    active
                      ? 'bg-[#6366F1] text-[#FAFAFA]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Model Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="model-select" className="font-medium text-[#A1A1AA]">
                Inference Model
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[#818CF8]">
                {activeModelObj?.defaults?.fps || activeModelObj?.limits?.max_fps || 24} fps · {inferenceResolution.width}×{inferenceResolution.height} render
              </span>
            </div>
            <select
              id="model-select"
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-full rounded-lg border border-white/[0.09] bg-[#09090B] px-3 py-2.5 font-mono text-xs text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
            >
              {models.length === 0 ? (
                <option value={selectedModel}>LTX 2.5 22B Distilled INT8 (Default)</option>
              ) : (
                models.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.name} ({m.slug})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Title & Prompt Composer */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="create-title" className="text-xs font-medium text-[#A1A1AA]">
                Project Title
              </label>
              <input
                id="create-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-white/[0.09] bg-[#09090B] px-3.5 py-2 text-sm text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="create-prompt" className="text-xs font-medium text-[#A1A1AA]">
                  Prompt
                </label>
                <span className="font-mono text-[11px] tabular-nums text-[#71717A]">
                  {prompt.length} chars
                </span>
              </div>
              <textarea
                id="create-prompt"
                rows={4}
                required
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  setUseCustomStoryboard(false);
                }}
                placeholder="Describe camera movement, subject lighting, texture, and motion pacing..."
                className="w-full resize-y rounded-lg border border-white/[0.09] bg-[#09090B] px-3.5 py-2.5 text-sm leading-relaxed text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#6366F1] focus:outline-none"
              />

              {/* Prompt Enhancer Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#71717A] mr-1">
                  <Wand2 className="h-3 w-3 text-[#818CF8]" />
                  Enhance:
                </span>
                {PROMPT_MODIFIERS.map((mod) => (
                  <button
                    key={mod.label}
                    type="button"
                    onClick={() => appendPromptModifier(mod.phrase)}
                    className="rounded-md border border-white/[0.08] bg-[#17171E] px-2 py-1 text-[11px] text-[#A1A1AA] hover:border-[#6366F1]/50 hover:text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    + {mod.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Negative Prompt */}
            <div className="rounded-lg border border-white/[0.07] bg-[#09090B]">
              <button
                type="button"
                onClick={() => setShowAdvancedPrompt((v) => !v)}
                className="flex w-full items-center justify-between px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#818CF8]" />
                  Negative Prompt & Guidance
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform',
                    showAdvancedPrompt && 'rotate-180'
                  )}
                />
              </button>
              {showAdvancedPrompt && (
                <div className="border-t border-white/[0.07] p-3 space-y-2">
                  <label
                    htmlFor="negative-prompt"
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A]"
                  >
                    Negative Prompt (excluded artifacts)
                  </label>
                  <input
                    id="negative-prompt"
                    type="text"
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                    placeholder="blurry, watermark, distorted geometry, flicker"
                    className="w-full rounded border border-white/[0.08] bg-[#101015] px-2.5 py-1.5 text-xs text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Variable Size & Aspect Ratio Picker */}
          <div className="space-y-2.5 rounded-lg border border-white/[0.08] bg-[#09090B] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]">
                <Maximize2 className="h-3.5 w-3.5 text-[#818CF8]" />
                Output Size & Aspect Ratio
              </span>
              <button
                type="button"
                onClick={() => setCustomSizeOpen((v) => !v)}
                className="font-mono text-[11px] text-[#818CF8] hover:underline cursor-pointer"
              >
                {customSizeOpen ? 'Hide custom W×H' : 'Custom W×H'}
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {ASPECT_PRESETS.map((preset) => {
                const active = aspectRatio === preset.id && !customSizeOpen;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleAspectSelect(preset)}
                    className={cn(
                      'flex flex-col items-center rounded-md border px-1.5 py-2 transition-colors cursor-pointer',
                      active
                        ? 'border-[#6366F1] bg-[#6366F1]/20 text-[#FAFAFA]'
                        : 'border-white/[0.08] bg-[#101015] text-[#A1A1AA] hover:border-white/25 hover:text-[#FAFAFA]'
                    )}
                  >
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {preset.label}
                    </span>
                    <span className="text-[10px] text-[#71717A]">{preset.tag}</span>
                  </button>
                );
              })}
            </div>

            {customSizeOpen && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label
                    htmlFor="custom-width"
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A] mb-1"
                  >
                    Width (px)
                  </label>
                  <input
                    id="custom-width"
                    type="number"
                    min={320}
                    max={2160}
                    step={16}
                    value={width}
                    onChange={(e) =>
                      handleCustomDimensionChange(Number(e.target.value), height)
                    }
                    className="w-full rounded border border-white/[0.09] bg-[#101015] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-height"
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A] mb-1"
                  >
                    Height (px)
                  </label>
                  <input
                    id="custom-height"
                    type="number"
                    min={320}
                    max={2160}
                    step={16}
                    value={height}
                    onChange={(e) =>
                      handleCustomDimensionChange(width, Number(e.target.value))
                    }
                    className="w-full rounded border border-white/[0.09] bg-[#101015] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between font-mono text-[11px] text-[#71717A] pt-0.5">
              <span>Canvas: {width}×{height} px</span>
              <span>deAPI step-64: {inferenceResolution.width}×{inferenceResolution.height}</span>
            </div>
          </div>

          {/* Duration & Tone */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="create-duration" className="text-xs font-medium text-[#A1A1AA]">
                Duration
              </label>
              <select
                id="create-duration"
                aria-label="Duration"
                value={duration}
                onChange={(e) => {
                  setDuration(Number(e.target.value));
                  setUseCustomStoryboard(false);
                }}
                className="w-full rounded-lg border border-white/[0.09] bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
              >
                <option value={8}>8s · 8 credits</option>
                <option value={12}>12s · 12 credits</option>
                <option value={15}>15s · 15 credits</option>
                <option value={30}>30s · 30 credits</option>
                <option value={60}>60s · 60 credits</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="create-tone" className="text-xs font-medium text-[#A1A1AA]">
                Direction Tone
              </label>
              <select
                id="create-tone"
                aria-label="Tone preset"
                value={tone}
                onChange={(e) => {
                  setTone(e.target.value);
                  setUseCustomStoryboard(false);
                }}
                className="w-full rounded-lg border border-white/[0.09] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#6366F1] focus:outline-none"
              >
                <option value="Editorial Precision">Editorial Precision</option>
                <option value="Calm Editorial">Calm Editorial</option>
                <option value="Documentary">Documentary</option>
                <option value="High-Contrast Minimal">High-Contrast Minimal</option>
              </select>
            </div>
          </div>

          {/* Reference Backdrop & Media Tray */}
          <div className="space-y-2.5 border-t border-white/[0.07] pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#A1A1AA]">Reference / Fallback Tray</span>
              <label className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#17171E] px-2.5 py-1 text-xs text-[#FAFAFA] cursor-pointer hover:border-[#6366F1]/60">
                <Upload className="h-3 w-3 text-[#818CF8]" />
                <span>Upload frames</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {BACKDROP_CHOICES.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => setBackdrop(b.src)}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-[11px] transition-colors cursor-pointer',
                    backdrop === b.src
                      ? 'border-[#6366F1] bg-[#6366F1]/20 text-[#FAFAFA]'
                      : 'border-white/[0.08] bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  )}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {uploadedMedia.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {uploadedMedia.map((item, idx) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-2 rounded-md border border-white/[0.1] bg-[#09090B] px-2.5 py-1 text-xs text-[#FAFAFA]"
                  >
                    <span className="font-mono text-[10px] text-[#818CF8]">0{idx + 1}</span>
                    <span className="max-w-[130px] truncate">{item.name}</span>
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
          </div>

          {uploadStatus && <p className="font-mono text-xs text-[#A1A1AA]">{uploadStatus}</p>}
          {pipelineError && (
            <p
              role="alert"
              className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2 text-xs text-[#EF4444]"
            >
              {pipelineError}
            </p>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleDraftStoryboard}
              disabled={isDrafting || isCompiling || !prompt.trim()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-[#17171E] px-3.5 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#6366F1]/60 hover:text-[#818CF8] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className={cn('h-3.5 w-3.5', isDrafting && 'animate-pulse text-[#818CF8]')} />
              <span>{isDrafting ? 'Drafting...' : 'Draft Storyboard (0 cr)'}</span>
            </button>

            <MagneticButton type="submit" disabled={isCompiling} className="flex-1 px-5 py-2.5">
              {isCompiling
                ? `Generating (${pct}%)`
                : `Generate Video (${useCustomStoryboard ? storyboardTotalSec : duration} cr)`}
            </MagneticButton>
          </div>
        </form>

        {/* Right Output Viewport + Payload Inspector */}
        <div className="lg:col-span-7 space-y-5">
          <CodeToVideoSplit
            movie={movie}
            fallbackImage={backdrop}
            renderUrl={renderUrl}
            mode="live-stream"
            editable
            promptPreview={prompt}
            modelSlug={selectedModel}
            onMovieChange={(next) => {
              setMovie(next);
              setUseCustomStoryboard(true);
            }}
            streamProgress={pct}
          />
          <PipelineProgressRail stage={stage} pct={pct} />
        </div>
      </div>

      {/* Pre-render Scene Storyboard Editor (Free, synced live to JSON + Preview Canvas) */}
      <section className="rounded-xl border border-white/[0.08] bg-[#101015] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                Scene Storyboard
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[#818CF8]">
                {movie.scenes.length} scenes · {storyboardTotalSec}s · {width}×{height}
              </span>
              {storyboardSource && (
                <span className="font-mono text-[11px] text-[#71717A]">
                  · directed via {storyboardSource === 'groq' ? 'Groq' : 'structured planner'}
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#17171E] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#6366F1]/60 disabled:opacity-40 cursor-pointer"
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
                className="flex flex-col justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#09090B] p-3.5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#818CF8]">
                        SCENE 0{idx + 1}
                      </span>
                      {beatInfo?.media_source && (
                        <span className="font-mono text-[10px] text-[#71717A]">
                          · {beatInfo.media_source}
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
                        className="w-14 rounded border border-white/[0.09] bg-[#101015] px-1.5 py-0.5 text-right font-mono text-[11px] text-[#FAFAFA]"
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
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md border border-white/[0.07] bg-[#101015]">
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
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/40 to-transparent px-2.5 py-1.5">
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
                        className="w-full rounded border border-white/[0.08] bg-[#101015] px-2.5 py-1.5 text-xs font-semibold text-[#FAFAFA] focus:border-[#6366F1]/60 focus:outline-none"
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
                        className="w-full resize-none rounded border border-white/[0.08] bg-[#101015] px-2.5 py-1.5 text-xs text-[#A1A1AA] focus:border-[#6366F1]/60 focus:text-[#FAFAFA] focus:outline-none"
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
                          className="w-full rounded border border-white/[0.08] bg-[#101015] px-2 py-1.5 text-[11px] text-[#FAFAFA]"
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
                          className="w-full rounded border border-white/[0.08] bg-[#101015] px-2 py-1.5 text-[11px] text-[#FAFAFA]"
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
                        className="w-full rounded border border-white/[0.07] bg-[#101015] px-2.5 py-1 font-mono text-[10px] text-[#71717A] focus:border-[#6366F1]/60 focus:text-[#FAFAFA] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
