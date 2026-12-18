import fs from 'node:fs/promises';
import path from 'node:path';
import { validateExternalMediaUrl } from './auth';
import { getSupabaseServiceClient, isSupabaseConfigured } from './supabase';

const DEAPI_BASE_URL = 'https://api.deapi.ai';

export interface DeapiModelLimits {
  min_width?: number;
  max_width?: number;
  min_height?: number;
  max_height?: number;
  resolution_step?: number;
  dimension_multiple?: number;
  min_frames?: number;
  max_frames?: number;
  min_fps?: number;
  max_fps?: number;
  min_steps?: number;
  max_steps?: number;
  min_guidance?: number;
  max_guidance?: number;
  max_pixels?: number;
  max_ratio?: number;
}

export interface DeapiModelSpec {
  slug: string;
  name: string;
  inference_types: string[];
  status?: string;
  tags?: string[];
  info?: {
    limits?: DeapiModelLimits;
    features?: Record<string, boolean | number | string>;
    defaults?: {
      width?: number;
      height?: number;
      frames?: number;
      fps?: number;
      steps?: number;
      guidance?: number;
    };
  };
}

export function getDeapiApiKey(): string {
  return process.env.DEAPI_API_KEY?.trim() || '';
}

let cachedModels: { items: DeapiModelSpec[]; fetchedAt: number; keyHint: string } | null = null;

const FALLBACK_VIDEO_MODEL: DeapiModelSpec = {
  slug: 'Ltx2_5_22B_Dist_INT8',
  name: 'LTX-2.5 22B Distilled INT8',
  inference_types: ['txt2video', 'img2video'],
  status: 'standard_model',
  info: {
    limits: {
      min_width: 256,
      max_width: 1024,
      min_height: 256,
      max_height: 1024,
      resolution_step: 32,
      min_frames: 25,
      max_frames: 161,
      min_fps: 24,
      max_fps: 24,
      min_steps: 4,
      max_steps: 12,
    },
    defaults: {
      width: 512,
      height: 768,
      frames: 97,
      fps: 24,
      steps: 8,
    },
  },
};

export async function fetchWithDeapiRateRetry(
  url: string,
  init: RequestInit,
  maxAttempts = 3
): Promise<Response> {
  let res = await fetch(url, init);
  for (let attempt = 1; attempt < maxAttempts && res.status === 429; attempt++) {
    const retryAfterSec = Number(res.headers.get('retry-after')) || 12;
    const waitMs = Math.min(25_000, Math.max(4_000, retryAfterSec * 1000));
    await new Promise((r) => setTimeout(r, waitMs));
    res = await fetch(url, init);
  }
  return res;
}

export async function fetchDeapiModels(apiKey: string): Promise<DeapiModelSpec[]> {
  const keyHint = apiKey.slice(0, 8);
  if (cachedModels && cachedModels.keyHint === keyHint && Date.now() - cachedModels.fetchedAt < 60 * 60_000) {
    return cachedModels.items;
  }

  const res = await fetch(`${DEAPI_BASE_URL}/api/v2/models?limit=100`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });

  if (res.status === 429) {
    return cachedModels?.items || [FALLBACK_VIDEO_MODEL];
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`deAPI /models HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const payload = (await res.json()) as { data?: DeapiModelSpec[] };
  const items = Array.isArray(payload.data) ? payload.data : [];
  cachedModels = { items, fetchedAt: Date.now(), keyHint };
  return items;
}

export async function listDeapiVideoModels(apiKey?: string): Promise<DeapiModelSpec[]> {
  if (!apiKey) {
    return [FALLBACK_VIDEO_MODEL];
  }
  try {
    const models = await fetchDeapiModels(apiKey);
    const videoModels = models.filter(
      (m) =>
        Array.isArray(m.inference_types) &&
        (m.inference_types.includes('txt2video') || m.inference_types.includes('img2video'))
    );
    return videoModels.length > 0 ? videoModels : [FALLBACK_VIDEO_MODEL];
  } catch {
    return [FALLBACK_VIDEO_MODEL];
  }
}

export async function selectDeapiVideoModel(
  apiKey: string,
  inferenceType: 'txt2video' | 'img2video',
  preferredSlug?: string
): Promise<DeapiModelSpec> {
  const models = await fetchDeapiModels(apiKey);
  const candidates = models.filter(
    (m) => Array.isArray(m.inference_types) && m.inference_types.includes(inferenceType)
  );

  if (candidates.length === 0) {
    return FALLBACK_VIDEO_MODEL;
  }

  if (preferredSlug) {
    const exact = candidates.find((m) => m.slug === preferredSlug);
    if (exact) return exact;
  }

  // Prefer production standard models & distilled fast video models (e.g. LTX / MiniMax)
  const score = (m: DeapiModelSpec): number => {
    let s = 0;
    if (m.status === 'standard_model') s += 40;
    if (/ltx2_5|ltx-2|ltx/i.test(m.slug)) s += 25;
    if (/dist/i.test(m.slug)) s += 10;
    if (/kling|veo|minimax|flux|seedance|wan/i.test(m.slug)) s += 15;
    if (m.tags?.includes('experimental')) s -= 5;
    return s;
  };

  candidates.sort((a, b) => score(b) - score(a));
  return candidates[0];
}

export async function selectDeapiImageModel(apiKey: string): Promise<DeapiModelSpec> {
  const models = await fetchDeapiModels(apiKey);
  const candidates = models.filter(
    (m) => Array.isArray(m.inference_types) && m.inference_types.includes('txt2img')
  );
  if (candidates.length === 0) {
    throw new Error('No enabled deAPI model supports txt2img on this account.');
  }
  candidates.sort((a, b) => {
    const sa = (/flux1schnell|zimage/i.test(a.slug) ? 20 : 0) + (a.status === 'standard_model' ? 10 : 0);
    const sb = (/flux1schnell|zimage/i.test(b.slug) ? 20 : 0) + (b.status === 'standard_model' ? 10 : 0);
    return sb - sa;
  });
  return candidates[0];
}

function snapToStep(value: number, step: number, min: number, max: number): number {
  const safeStep = Math.max(1, step);
  const minAligned = Math.ceil(min / safeStep) * safeStep;
  const maxAligned = Math.floor(max / safeStep) * safeStep;
  const snapped = Math.round(value / safeStep) * safeStep;
  return Math.max(minAligned, Math.min(maxAligned, snapped));
}

export function buildVideoParams(
  model: DeapiModelSpec,
  requestedDurationSec: number,
  targetWidth = 1080,
  targetHeight = 1920,
  options?: { steps?: number; seed?: number }
) {
  const limits = model.info?.limits || {};
  const defaults = model.info?.defaults || {};
  const features = model.info?.features || {};

  const step = limits.dimension_multiple || limits.resolution_step || 64;
  const minW = Math.ceil((limits.min_width || 256) / step) * step;
  const maxW = Math.floor((limits.max_width || 1344) / step) * step;
  const minH = Math.ceil((limits.min_height || 256) / step) * step;
  const maxH = Math.floor((limits.max_height || 1344) / step) * step;
  const maxPixels = limits.max_pixels || maxW * maxH;
  const maxRatio = limits.max_ratio || 2.5;

  const safeW = Math.max(128, targetWidth);
  const safeH = Math.max(128, targetHeight);
  const targetRatio = safeW / safeH;

  // Search grid of valid (w, h) multiples of `step` to pick closest aspect ratio with crisp high detail
  let bestW = defaults.width || minW;
  let bestH = defaults.height || minH;
  let bestScore = -Infinity;

  for (let w = minW; w <= maxW; w += step) {
    for (let h = minH; h <= maxH; h += step) {
      if (w * h > maxPixels) continue;
      const ratio = w / h;
      if (Math.max(ratio, 1 / ratio) > maxRatio + 0.001) continue;

      const ratioError = Math.abs(Math.log(ratio / targetRatio));
      // Prefer near-exact orientation & aspect ratio match, then higher pixel budget (close to requested or optimal)
      const areaScore = (w * h) / maxPixels;
      const distancePenalty = Math.abs(w - safeW) / Math.max(safeW, maxW) * 0.08;
      const candidateScore = -ratioError * 10 + areaScore * 0.45 - distancePenalty;
      if (candidateScore > bestScore) {
        bestScore = candidateScore;
        bestW = w;
        bestH = h;
      }
    }
  }

  const width = snapToStep(bestW, step, minW, maxW);
  const height = snapToStep(bestH, step, minH, maxH);

  const minFps = limits.min_fps || 8;
  const maxFps = limits.max_fps || 30;
  const fps = Math.max(minFps, Math.min(maxFps, defaults.fps || 24));

  const minFrames = limits.min_frames || 25;
  const maxFrames = limits.max_frames || 161;
  const targetFrames = Math.round(Math.min(10, Math.max(2, requestedDurationSec)) * fps);
  const frames = Math.max(minFrames, Math.min(maxFrames, targetFrames || defaults.frames || minFrames));

  const seed =
    typeof options?.seed === 'number' && Number.isFinite(options.seed) && options.seed > 0
      ? Math.round(options.seed)
      : Math.floor(Math.random() * 2_000_000_000) + 1;

  const extra: Record<string, unknown> = {};
  if (features.supports_steps !== false && typeof (options?.steps ?? defaults.steps ?? limits.max_steps) === 'number') {
    const s = options?.steps ?? defaults.steps ?? Math.min(20, limits.max_steps || 8);
    extra.steps = Math.max(limits.min_steps || 1, Math.min(limits.max_steps || 30, s));
  }
  if (features.supports_guidance === true && typeof defaults.guidance === 'number') {
    extra.guidance = defaults.guidance;
  }

  return { width, height, frames, fps, seed, extra };
}

export async function submitDeapiTextToVideo(params: {
  apiKey: string;
  prompt: string;
  negativePrompt?: string;
  durationSec: number;
  width?: number;
  height?: number;
  modelSlug?: string;
  steps?: number;
  seed?: number;
  webhookUrl?: string;
}): Promise<{
  requestId: string;
  modelSlug: string;
  width: number;
  height: number;
  fps: number;
  frames: number;
}> {
  const model = await selectDeapiVideoModel(params.apiKey, 'txt2video', params.modelSlug);
  const v = buildVideoParams(model, params.durationSec, params.width, params.height, {
    steps: params.steps,
    seed: params.seed,
  });
  const features = model.info?.features || {};

  const body: Record<string, unknown> = {
    prompt: params.prompt.slice(0, 1500),
    model: model.slug,
    width: v.width,
    height: v.height,
    frames: v.frames,
    fps: v.fps,
    seed: v.seed,
    ...v.extra,
  };

  if (features.supports_negative_prompt !== false && params.negativePrompt) {
    body.negative_prompt = params.negativePrompt;
  }
  if (params.webhookUrl && params.webhookUrl.startsWith('https://')) {
    body.webhook_url = params.webhookUrl;
  }

  const res = await fetchWithDeapiRateRetry(`${DEAPI_BASE_URL}/api/v2/videos/generations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  const json = (await res.json().catch(() => ({}))) as {
    data?: { request_id?: string };
    message?: string;
    errors?: Record<string, unknown>;
  };

  if (!res.ok || !json.data?.request_id) {
    const detail = json.errors ? ` (${JSON.stringify(json.errors)})` : '';
    throw new Error((json.message || `deAPI txt2video HTTP ${res.status}`) + detail);
  }

  return {
    requestId: json.data.request_id,
    modelSlug: model.slug,
    width: v.width,
    height: v.height,
    fps: v.fps,
    frames: v.frames,
  };
}

async function loadMediaBlob(mediaUrl: string): Promise<{ blob: Blob; filename: string }> {
  if (mediaUrl.startsWith('/src/assets/')) {
    const assetsRoot = path.resolve(process.cwd(), 'src', 'assets');
    const resolved = path.resolve(process.cwd(), mediaUrl.slice(1));
    if (!resolved.startsWith(assetsRoot + path.sep)) {
      throw new Error('Blocked local path outside assets directory.');
    }
    const buf = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return { blob: new Blob([buf], { type: mime }), filename: path.basename(resolved) };
  }

  if (!validateExternalMediaUrl(mediaUrl)) {
    throw new Error('Invalid image URL for image-to-video animation.');
  }

  const res = await fetch(mediaUrl);
  if (!res.ok) {
    throw new Error(`Could not fetch source image (${res.status}) for animation.`);
  }
  const arrBuf = await res.arrayBuffer();
  const ct = res.headers.get('content-type') || 'image/jpeg';
  return { blob: new Blob([arrBuf], { type: ct }), filename: 'first_frame.jpg' };
}

export async function submitDeapiImageToVideo(params: {
  apiKey: string;
  imageUrl: string;
  prompt: string;
  negativePrompt?: string;
  durationSec: number;
  width?: number;
  height?: number;
  modelSlug?: string;
  steps?: number;
  seed?: number;
  webhookUrl?: string;
}): Promise<{
  requestId: string;
  modelSlug: string;
  width: number;
  height: number;
  fps: number;
  frames: number;
}> {
  const model = await selectDeapiVideoModel(params.apiKey, 'img2video', params.modelSlug);
  const v = buildVideoParams(model, params.durationSec, params.width, params.height, {
    steps: params.steps,
    seed: params.seed,
  });
  const { blob, filename } = await loadMediaBlob(params.imageUrl);

  const form = new FormData();
  form.append('first_frame_image', blob, filename);
  form.append('prompt', params.prompt.slice(0, 1500));
  form.append('model', model.slug);
  form.append('width', String(v.width));
  form.append('height', String(v.height));
  form.append('frames', String(v.frames));
  form.append('fps', String(v.fps));
  form.append('seed', String(v.seed));
  for (const [k, val] of Object.entries(v.extra)) {
    form.append(k, String(val));
  }
  if (params.negativePrompt && model.info?.features?.supports_negative_prompt !== false) {
    form.append('negative_prompt', params.negativePrompt);
  }
  if (params.webhookUrl && params.webhookUrl.startsWith('https://')) {
    form.append('webhook_url', params.webhookUrl);
  }

  const res = await fetchWithDeapiRateRetry(`${DEAPI_BASE_URL}/api/v2/videos/animations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      Accept: 'application/json',
    },
    body: form,
  });

  const json = (await res.json().catch(() => ({}))) as {
    data?: { request_id?: string };
    message?: string;
    errors?: Record<string, unknown>;
  };

  if (!res.ok || !json.data?.request_id) {
    const detail = json.errors ? ` (${JSON.stringify(json.errors)})` : '';
    throw new Error((json.message || `deAPI img2video HTTP ${res.status}`) + detail);
  }

  return {
    requestId: json.data.request_id,
    modelSlug: model.slug,
    width: v.width,
    height: v.height,
    fps: v.fps,
    frames: v.frames,
  };
}

export async function getDeapiJobStatus(
  apiKey: string,
  requestId: string
): Promise<{
  status: 'pending' | 'processing' | 'done' | 'error';
  resultUrl: string | null;
  preview: string | null;
  errorMessage: string | null;
}> {
  const res = await fetch(`${DEAPI_BASE_URL}/api/v2/jobs/${encodeURIComponent(requestId)}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });

  const json = (await res.json().catch(() => ({}))) as {
    data?: {
      status?: string;
      result_url?: string | null;
      preview?: string | null;
      error?: string | null;
      error_reason?: string | null;
    };
    message?: string;
  };

  if (!res.ok) {
    throw new Error(json.message || `deAPI job status HTTP ${res.status}`);
  }

  const st = json.data?.status;
  const status: 'pending' | 'processing' | 'done' | 'error' =
    st === 'done' ? 'done' : st === 'error' ? 'error' : st === 'processing' ? 'processing' : 'pending';

  return {
    status,
    resultUrl: json.data?.result_url || null,
    preview: json.data?.preview || null,
    errorMessage: json.data?.error_reason || json.data?.error || null,
  };
}

export async function mirrorDeapiVideoToStorage(remoteUrl: string, reelId: string): Promise<string> {
  if (!validateExternalMediaUrl(remoteUrl)) return remoteUrl;
  const sb = getSupabaseServiceClient();
  if (!sb || !isSupabaseConfigured()) return remoteUrl;

  try {
    const vidRes = await fetch(remoteUrl);
    if (!vidRes.ok) return remoteUrl;
    const arrayBuf = await vidRes.arrayBuffer();
    const objectPath = `renders/${reelId}_${Date.now()}.mp4`;
    const { error } = await sb.storage.from('reel-inputs').upload(objectPath, Buffer.from(arrayBuf), {
      contentType: 'video/mp4',
      upsert: true,
    });
    if (!error) {
      const publicUrl = sb.storage.from('reel-inputs').getPublicUrl(objectPath).data.publicUrl;
      if (publicUrl) return publicUrl;
    }
  } catch (err) {
    console.warn('[deapi:mirror]', err instanceof Error ? err.message : String(err));
  }
  return remoteUrl;
}
