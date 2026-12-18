import {
  GALLERY_FIXTURES,
  HERO_MOVIE_DEFINITION,
  REELS_FIXTURES,
  type GalleryItem,
  type InputType,
  type MovieDefinition,
  type PipelineStage,
  type Reel,
} from '../mock-data';
import { getSupabaseBrowserClient } from '../supabase-browser';

// Shared API helper with credentialed cookies & CSRF header
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    if (res.status === 404 && contentType.includes('text/html')) {
      throw new Error(
        'Backend API returned 404 HTML (static preview without server). Refresh the live preview or re-publish the app.'
      );
    }
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

let sessionEnsured: Promise<void> | null = null;
export async function ensureStudioSession(): Promise<void> {
  if (!sessionEnsured) {
    sessionEnsured = (async () => {
      try {
        const me = await apiFetch<{ authenticated: boolean }>('/api/auth/me');
        if (!me.authenticated) {
          await apiFetch('/api/auth/session', {
            method: 'POST',
            body: JSON.stringify({
              email: 'maya@northlight.studio',
              name: 'Maya Chen',
              plan: 'creator',
            }),
          });
        }
      } catch {
        // fallback handled gracefully
      }
    })();
  }
  return sessionEnsured;
}

export async function signInSession(email: string, name?: string) {
  sessionEnsured = null;
  return apiFetch<{ authenticated: boolean; user: { id: string; email: string; name: string } }>(
    '/api/auth/session',
    {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    }
  );
}

function inferAspectRatio(width?: number, height?: number): string {
  if (!width || !height) return '9:16';
  const r = width / height;
  if (Math.abs(r - 9 / 16) < 0.04) return '9:16';
  if (Math.abs(r - 16 / 9) < 0.04) return '16:9';
  if (Math.abs(r - 1) < 0.04) return '1:1';
  if (Math.abs(r - 4 / 5) < 0.04) return '4:5';
  if (Math.abs(r - 4 / 3) < 0.04) return '4:3';
  if (Math.abs(r - 3 / 4) < 0.04) return '3:4';
  return `${width}:${height}`;
}

function normalizeServerReel(row: Record<string, unknown>): Reel {
  const rawMovie = (row.movie_definition || HERO_MOVIE_DEFINITION) as MovieDefinition;
  const stage = (row.stage as PipelineStage) || 'script';
  const width = typeof rawMovie.width === 'number' ? rawMovie.width : 1080;
  const height = typeof rawMovie.height === 'number' ? rawMovie.height : 1920;
  const aspectRatio = rawMovie.aspect_ratio || inferAspectRatio(width, height);
  return {
    id: String(row.id),
    title: String(row.title || 'Untitled Reel'),
    input_type: (row.input_type as InputType) || 'text',
    pct: Number(row.pct ?? 0),
    stage,
    script: String(row.script || ''),
    movie_definition: {
      resolution: rawMovie.resolution || `${width}x${height}`,
      width,
      height,
      aspect_ratio: aspectRatio,
      ...(rawMovie.model ? { model: rawMovie.model } : {}),
      fps: rawMovie.fps || 60,
      quality: rawMovie.quality === 'draft' ? 'draft' : 'high',
      audio_track: rawMovie.audio_track,
      scenes: Array.isArray(rawMovie.scenes) ? rawMovie.scenes : [],
    },
    json2video_movie_id: String(row.json2video_movie_id || row.id || ''),
    render_url: (row.render_url as string | null) ?? null,
    thumbnail_url: String(row.thumbnail_url || REELS_FIXTURES[0].thumbnail_url),
    duration_sec: Number(row.duration_sec || 15),
    aspect_ratio: aspectRatio,
    is_public: Boolean(row.is_public),
    category: String(row.category || 'Custom'),
    views: Number(row.views || 0),
    completion_rate: Number(row.completion_rate || 0),
    created_at: String(row.created_at || new Date().toISOString()),
    prompt: String(row.prompt || ''),
    tone: String(row.tone || 'Editorial Precision'),
    accent_hex: '#818CF8',
  };
}

export interface VideoModelSpec {
  slug: string;
  name: string;
  inference_types: string[];
  status?: string;
  limits: {
    min_width?: number;
    max_width?: number;
    min_height?: number;
    max_height?: number;
    dimension_multiple?: number;
    resolution_step?: number;
    min_frames?: number;
    max_frames?: number;
    min_fps?: number;
    max_fps?: number;
    min_steps?: number;
    max_steps?: number;
    max_pixels?: number;
    max_ratio?: number;
  };
  defaults: {
    width?: number;
    height?: number;
    frames?: number;
    fps?: number;
    steps?: number;
  };
}

const FALLBACK_MODELS: VideoModelSpec[] = [
  {
    slug: 'Ltx2_5_22B_Dist_INT8',
    name: 'LTX-2.5 22B Distilled INT8',
    inference_types: ['txt2video', 'img2video'],
    status: 'standard_model',
    limits: {
      min_width: 512,
      max_width: 1344,
      min_height: 512,
      max_height: 1344,
      dimension_multiple: 64,
      min_frames: 49,
      max_frames: 241,
      min_fps: 24,
      max_fps: 24,
      max_pixels: 1032192,
      max_ratio: 2,
    },
    defaults: { width: 576, height: 1024, frames: 97, fps: 24, steps: 8 },
  },
];

export async function getVideoModels(): Promise<VideoModelSpec[]> {
  try {
    const data = await apiFetch<{ models: VideoModelSpec[] }>('/api/reels/models');
    return Array.isArray(data.models) && data.models.length > 0 ? data.models : FALLBACK_MODELS;
  } catch {
    return FALLBACK_MODELS;
  }
}

export async function getReels(filters?: {
  search?: string;
  inputType?: InputType | 'all';
  stage?: string;
}): Promise<Reel[]> {
  try {
    await ensureStudioSession();
    const qs = new URLSearchParams();
    if (filters?.search) qs.set('search', filters.search);
    if (filters?.inputType && filters.inputType !== 'all') qs.set('input_type', filters.inputType);
    if (filters?.stage && filters.stage !== 'all') qs.set('stage', filters.stage);

    const data = await apiFetch<{ items: Array<Record<string, unknown>> }>(
      `/api/reels?${qs.toString()}`
    );
    return data.items.map(normalizeServerReel);
  } catch {
    return [...REELS_FIXTURES];
  }
}

export async function getReelById(id: string): Promise<Reel | undefined> {
  try {
    await ensureStudioSession();
    const data = await apiFetch<{ reel: Record<string, unknown> }>(`/api/reels/${encodeURIComponent(id)}`);
    return normalizeServerReel(data.reel);
  } catch {
    return REELS_FIXTURES.find((r) => r.id === id);
  }
}

export async function toggleReelPublic(id: string): Promise<Reel | undefined> {
  await ensureStudioSession();
  const data = await apiFetch<{ reel: Record<string, unknown> }>(
    `/api/reels/${encodeURIComponent(id)}/publish`,
    { method: 'POST' }
  );
  return normalizeServerReel(data.reel);
}

export async function deleteReelById(id: string): Promise<void> {
  await ensureStudioSession();
  await apiFetch(`/api/reels/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function requestSignedUploadUrl(filename: string, contentType: string) {
  return apiFetch<{
    signed_url: string | null;
    path: string;
    public_url: string;
  }>('/api/reels/upload', {
    method: 'POST',
    body: JSON.stringify({ filename, contentType }),
  });
}

export interface StoryboardBeat {
  id: string;
  headline: string;
  narration: string;
  search_query: string;
  duration: number;
  animation: 'ken-burns-in' | 'zoom-out';
  accent_color: string;
  media_url?: string;
  media_source?: string;
}

export async function planReelStoryboard(payload: {
  title: string;
  prompt: string;
  input_type: InputType;
  duration_sec: number;
  tone: string;
  media_urls?: string[];
  source_media_url?: string;
  width?: number;
  height?: number;
  aspect_ratio?: string;
  model?: string;
  negative_prompt?: string;
}): Promise<{
  script: string;
  storyboard: StoryboardBeat[];
  movie_definition: MovieDefinition;
  source: 'groq' | 'template';
}> {
  await ensureStudioSession();
  return apiFetch('/api/reels/plan', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createReelFromPrompt(payload: {
  title: string;
  prompt: string;
  input_type: InputType;
  duration_sec: number;
  tone: string;
  thumbnail_url?: string;
  source_media_urls?: string[];
  custom_movie_definition?: MovieDefinition;
  anonymousTrial?: boolean;
  width?: number;
  height?: number;
  aspect_ratio?: string;
  model?: string;
  negative_prompt?: string;
}): Promise<Reel> {
  if (!payload.anonymousTrial) {
    await ensureStudioSession();
  }

  const data = await apiFetch<{ reel: Record<string, unknown> }>('/api/reels', {
    method: 'POST',
    body: JSON.stringify({
      title: payload.title,
      prompt: payload.prompt,
      input_type: payload.input_type,
      duration_sec: payload.duration_sec,
      tone: payload.tone,
      source_media_url: payload.thumbnail_url,
      source_media_urls: payload.source_media_urls,
      custom_movie_definition: payload.custom_movie_definition,
      width: payload.width,
      height: payload.height,
      aspect_ratio: payload.aspect_ratio,
      model: payload.model,
      negative_prompt: payload.negative_prompt,
    }),
  });

  return normalizeServerReel(data.reel);
}

export interface PipelineStreamUpdate {
  reel_id: string;
  stage: PipelineStage;
  pct: number;
  job_status?: string;
  render_url?: string | null;
  movie_definition?: MovieDefinition;
  error?: string | null;
  message?: string;
}

export function subscribeToReelPipeline(
  reelId: string,
  userId: string | null,
  onUpdate: (evt: PipelineStreamUpdate) => void
): () => void {
  const es = new EventSource(`/api/reels/${encodeURIComponent(reelId)}/stream`);
  es.onmessage = (msg) => {
    try {
      const parsed = JSON.parse(msg.data) as PipelineStreamUpdate;
      onUpdate(parsed);
    } catch {
      // ignore malformed frames
    }
  };

  // Also subscribe to Supabase Realtime postgres_changes on `reels` and `render_jobs` when configured
  const sb = getSupabaseBrowserClient();
  let channel: ReturnType<NonNullable<typeof sb>['channel']> | null = null;
  if (sb && userId) {
    channel = sb
      .channel(`studio-reel-${reelId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'reels', filter: `user_id=eq.${userId}` },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (row.id === reelId) {
            onUpdate({
              reel_id: reelId,
              stage: row.stage as PipelineStage,
              pct: Number(row.pct || 0),
              render_url: (row.render_url as string | null) ?? null,
              movie_definition: row.movie_definition as MovieDefinition | undefined,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'render_jobs', filter: `reel_id=eq.${reelId}` },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          onUpdate({
            reel_id: reelId,
            stage: row.status === 'failed' ? 'failed' : row.status === 'done' ? 'ready_to_publish' : 'render',
            pct: row.status === 'done' ? 100 : 80,
            job_status: String(row.status || ''),
            error: (row.error_message as string | null) ?? null,
          });
        }
      )
      .subscribe();
  }

  return () => {
    es.close();
    if (sb && channel) {
      void sb.removeChannel(channel);
    }
  };
}

export async function getGalleryItems(category?: string): Promise<GalleryItem[]> {
  try {
    const qs = new URLSearchParams();
    if (category && category !== 'All') qs.set('category', category);
    const data = await apiFetch<{ items: Array<Record<string, unknown>> }>(
      `/api/gallery?${qs.toString()}`
    );
    return data.items.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      creator_name: 'ReelForge Studio',
      creator_handle: '@reelforge',
      category: String(row.category || 'Editorial'),
      input_type: (row.input_type as InputType) || 'text',
      duration_sec: Number(row.duration_sec || 15),
      views: Number(row.views || 0),
      remixes: 124,
      thumbnail_url: String(row.thumbnail_url),
      render_url: (row.render_url as string | null) ?? null,
      movie_definition: row.movie_definition as MovieDefinition,
      script: String(row.script || ''),
      accent_hex: '#818CF8',
      created_at: String(row.created_at),
    }));
  } catch {
    if (!category || category === 'All') return GALLERY_FIXTURES;
    return GALLERY_FIXTURES.filter((g) => g.category === category);
  }
}

export async function getGalleryItemById(id: string): Promise<GalleryItem | undefined> {
  try {
    const data = await apiFetch<{ reel: Record<string, unknown> }>(
      `/api/gallery/${encodeURIComponent(id)}`
    );
    const row = data.reel;
    return {
      id: String(row.id),
      title: String(row.title),
      creator_name: 'ReelForge Studio',
      creator_handle: '@reelforge',
      category: String(row.category || 'Editorial'),
      input_type: (row.input_type as InputType) || 'text',
      duration_sec: Number(row.duration_sec || 15),
      views: Number(row.views || 0),
      remixes: 124,
      thumbnail_url: String(row.thumbnail_url),
      render_url: (row.render_url as string | null) ?? null,
      movie_definition: row.movie_definition as MovieDefinition,
      script: String(row.script || ''),
      accent_hex: '#818CF8',
      created_at: String(row.created_at),
    };
  } catch {
    return GALLERY_FIXTURES.find((g) => g.id === id);
  }
}

export function getHeroMovieDefinition(): MovieDefinition {
  return HERO_MOVIE_DEFINITION;
}
