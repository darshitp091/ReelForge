import crypto from 'node:crypto';
import { Router } from 'express';
import {
  createReelRecord,
  deleteUserReel,
  getReelBasic,
  getUserMonthlyReelCount,
  getUserReelWithActivity,
  listUserReels,
  reelEvents,
  updateReelRecord,
  type ReelStreamEvent,
} from '../lib/store';
import {
  readTrialCookie,
  resolveUserSession,
  setSignedCookie,
  TRIAL_COOKIE_NAME,
  validateExternalMediaUrl,
  verifySameOriginMutation,
} from '../lib/auth';
import { getSupabaseServiceClient, isSupabaseConfigured } from '../lib/supabase';
import { getDeapiApiKey, listDeapiVideoModels } from '../lib/deapi';
import { planReelStoryboard, runReelGenerationPipeline } from '../lib/pipeline';
import type { InputType, Json2VideoMovieDefinition, ReelsRow } from '../types';

export const reelsRouter = Router();

const FALLBACK_THUMBS: Record<InputType, string> = {
  text: '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
  image: '/src/assets/images/reel_watches_macro_1797486166375.jpg',
  video: '/src/assets/images/reel_architecture_concrete_1797486165816.jpg',
};

function getBearerToken(authHeader?: string): string | undefined {
  return authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
}

function validateCustomMovieDefinition(raw: unknown): Json2VideoMovieDefinition | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Json2VideoMovieDefinition;
  if (!Array.isArray(candidate.scenes) || candidate.scenes.length === 0 || candidate.scenes.length > 8) {
    return null;
  }
  for (const sc of candidate.scenes) {
    if (!sc || !Array.isArray(sc.elements)) return null;
    for (const el of sc.elements) {
      if ((el.type === 'image' || el.type === 'video' || el.type === 'audio') && el.src) {
        if (!validateExternalMediaUrl(el.src)) return null;
      }
    }
  }
  return candidate;
}

function parseTargetDimensions(body: {
  width?: unknown;
  height?: unknown;
  aspect_ratio?: unknown;
}) {
  const ratioPresets: Record<string, { w: number; h: number }> = {
    '9:16': { w: 1080, h: 1920 },
    '16:9': { w: 1920, h: 1080 },
    '1:1': { w: 1080, h: 1080 },
    '4:5': { w: 1080, h: 1350 },
    '4:3': { w: 1440, h: 1080 },
    '3:4': { w: 1080, h: 1440 },
  };
  const ratioStr = typeof body?.aspect_ratio === 'string' ? body.aspect_ratio.trim() : '';
  const preset = ratioPresets[ratioStr];
  const rawW = Number(body?.width);
  const rawH = Number(body?.height);
  const width =
    Number.isFinite(rawW) && rawW >= 256 && rawW <= 3840
      ? Math.round(rawW)
      : preset?.w || 1080;
  const height =
    Number.isFinite(rawH) && rawH >= 256 && rawH <= 3840
      ? Math.round(rawH)
      : preset?.h || 1920;
  const aspectRatio = ratioStr || `${width}:${height}`;
  return { width, height, aspectRatio };
}

// GET /api/reels/models — list active deAPI video generation models & limits
reelsRouter.get('/models', async (_req, res) => {
  const models = await listDeapiVideoModels(getDeapiApiKey());
  res.json({
    models: models.map((m) => ({
      slug: m.slug,
      name: m.name,
      inference_types: m.inference_types,
      status: m.status,
      limits: m.info?.limits || {},
      defaults: m.info?.defaults || {},
      features: m.info?.features || {},
    })),
  });
});

// POST /api/reels/upload — returns signed Supabase Storage upload URL (or local preview URL)
reelsRouter.post('/upload', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }

  const user = await resolveUserSession(req);
  const trial = readTrialCookie(req);

  if (!user && trial?.used) {
    res.status(429).json({ error: 'Anonymous trial limit reached. Sign in to upload more media.' });
    return;
  }

  const body = req.body as { filename?: string; contentType?: string };
  const safeName = (body?.filename || 'media.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${user?.id || 'anon'}/${Date.now()}_${safeName}`;

  const sb = getSupabaseServiceClient();
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb.storage
      .from('reel-inputs')
      .createSignedUploadUrl(objectPath);
    if (!error && data) {
      const publicUrl = sb.storage.from('reel-inputs').getPublicUrl(objectPath).data.publicUrl;
      res.json({
        signed_url: data.signedUrl,
        token: data.token,
        path: objectPath,
        public_url: publicUrl,
      });
      return;
    }
  }

  if (!user && !trial) {
    setSignedCookie(
      res,
      TRIAL_COOKIE_NAME,
      { id: crypto.randomBytes(6).toString('hex'), used: false, iat: Date.now() },
      1000 * 60 * 60 * 24 * 30
    );
  }

  res.json({
    signed_url: null,
    path: objectPath,
    public_url: safeName.match(/\.(jpg|jpeg|png|webp)$/i)
      ? FALLBACK_THUMBS.image
      : FALLBACK_THUMBS.video,
  });
});

// POST /api/reels/plan — 0-credit free multi-scene storyboard + stock resolver preview
reelsRouter.post('/plan', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }

  const user = await resolveUserSession(req);
  const body = req.body as {
    title?: string;
    prompt?: string;
    input_type?: InputType;
    duration_sec?: number;
    tone?: string;
    source_media_url?: string;
    media_urls?: string[];
    width?: number;
    height?: number;
    aspect_ratio?: string;
    model?: string;
  };

  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt) {
    res.status(400).json({ error: 'Prompt or creative brief is required to plan a storyboard.' });
    return;
  }

  const inputType: InputType =
    body?.input_type === 'image' || body?.input_type === 'video' ? body.input_type : 'text';
  const durationSec = Math.min(120, Math.max(6, Number(body?.duration_sec) || 15));
  const title =
    (typeof body?.title === 'string' && body.title.trim().slice(0, 120)) ||
    prompt.split(' ').slice(0, 5).join(' ');
  const tone = (typeof body?.tone === 'string' && body.tone.trim()) || 'Editorial Precision';
  const dims = parseTargetDimensions(body);
  const model = typeof body?.model === 'string' && body.model.trim() ? body.model.trim() : undefined;

  const rawUrls = [
    ...(Array.isArray(body?.media_urls) ? body.media_urls : []),
    ...(typeof body?.source_media_url === 'string' && body.source_media_url.trim()
      ? [body.source_media_url.trim()]
      : []),
  ]
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(Boolean)
    .slice(0, 8);

  for (const url of rawUrls) {
    if (!validateExternalMediaUrl(url)) {
      res.status(400).json({ error: `Invalid media URL: ${url}` });
      return;
    }
  }

  try {
    const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const planned = await planReelStoryboard({
      userId: user?.id || 'studio_preview',
      title,
      prompt,
      inputType,
      durationSec,
      tone,
      mediaUrls: rawUrls,
      appUrl,
      width: dims.width,
      height: dims.height,
      aspectRatio: dims.aspectRatio,
      model,
    });
    res.json(planned);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to plan storyboard',
    });
  }
});

// GET /api/reels — list current user's reels (auth required)
reelsRouter.get('/', async (req, res) => {
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const result = await listUserReels(
    user.id,
    {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      inputType: typeof req.query.input_type === 'string' ? req.query.input_type : undefined,
      stage: typeof req.query.stage === 'string' ? req.query.stage : undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 24,
    },
    getBearerToken(req.headers.authorization)
  );

  res.json(result);
});

// POST /api/reels — create reel & start 4-stage pipeline (optional auth; 1 capped 15s anon trial)
reelsRouter.post('/', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }

  const user = await resolveUserSession(req);
  const trial = readTrialCookie(req);

  if (!user && trial?.used) {
    res.status(429).json({
      error: 'Free trial limit reached (1 reel per browser). Sign up for 30 monthly credits.',
    });
    return;
  }

  const body = req.body as {
    title?: string;
    prompt?: string;
    input_type?: InputType;
    duration_sec?: number;
    tone?: string;
    source_media_url?: string;
    source_media_urls?: string[];
    custom_movie_definition?: unknown;
    category?: string;
    width?: number;
    height?: number;
    aspect_ratio?: string;
    model?: string;
    negative_prompt?: string;
  };

  const dims = parseTargetDimensions(body);
  const preferredModel = typeof body?.model === 'string' && body.model.trim() ? body.model.trim() : undefined;
  const negativePrompt =
    typeof body?.negative_prompt === 'string' && body.negative_prompt.trim()
      ? body.negative_prompt.trim().slice(0, 500)
      : undefined;

  const inputType: InputType =
    body?.input_type === 'image' || body?.input_type === 'video' ? body.input_type : 'text';
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt) {
    res.status(400).json({ error: 'Prompt or description is required.' });
    return;
  }

  const mediaUrls = [
    ...(Array.isArray(body?.source_media_urls) ? body.source_media_urls : []),
    ...(typeof body?.source_media_url === 'string' && body.source_media_url.trim()
      ? [body.source_media_url.trim()]
      : []),
  ]
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx)
    .slice(0, 8);

  for (const url of mediaUrls) {
    if (!validateExternalMediaUrl(url)) {
      res.status(400).json({ error: 'Invalid media URL.' });
      return;
    }
  }
  const sourceMediaUrl = mediaUrls[0] || null;

  let customMovieDefinition: Json2VideoMovieDefinition | undefined;
  if (body?.custom_movie_definition) {
    const validated = validateCustomMovieDefinition(body.custom_movie_definition);
    if (!validated) {
      res.status(400).json({ error: 'Invalid custom storyboard movie_definition or media URL.' });
      return;
    }
    customMovieDefinition = validated;
  }

  // Enforce per-plan monthly generation cap for signed-in users
  const token = getBearerToken(req.headers.authorization);
  if (user) {
    const monthlyCount = await getUserMonthlyReelCount(user.id, token);
    if (monthlyCount >= user.monthly_cap_reels) {
      res.status(429).json({
        error: `Monthly generation cap (${user.monthly_cap_reels} reels) reached for your ${user.plan} plan.`,
      });
      return;
    }
  }

  // Anonymous trials are hard-capped at 15s to protect JSON2Video's 600-credit allowance
  const requestedDur = Number(body?.duration_sec) || 15;
  const durationSec = user
    ? Math.min(120, Math.max(6, requestedDur))
    : Math.min(15, Math.max(6, requestedDur));

  const title =
    (typeof body?.title === 'string' && body.title.trim().slice(0, 120)) ||
    prompt.split(' ').slice(0, 5).join(' ');

  const now = new Date().toISOString();
  const reelId = `reel_${crypto.randomBytes(5).toString('hex')}`;
  const ownerId = user?.id || `anon_${trial?.id || crypto.randomBytes(4).toString('hex')}`;

  const customLeadThumb = customMovieDefinition?.scenes
    .flatMap((s) => s.elements)
    .find((e) => e.type === 'image' && e.src)?.src;

  const row: ReelsRow = {
    id: reelId,
    user_id: ownerId,
    title,
    input_type: inputType,
    prompt,
    tone: (typeof body?.tone === 'string' && body.tone.trim()) || 'Editorial Precision',
    duration_sec: durationSec,
    source_media_url: sourceMediaUrl,
    pct: 5,
    stage: 'script',
    live: false,
    script: '',
    movie_definition: customMovieDefinition || {
      resolution: dims.width === 1080 && dims.height === 1920 ? '1080x1920' : `${dims.width}x${dims.height}`,
      width: dims.width,
      height: dims.height,
      aspect_ratio: dims.aspectRatio,
      ...(preferredModel ? { model: preferredModel } : {}),
      quality: 'high',
      fps: 60,
      scenes: [],
    },
    render_url: null,
    thumbnail_url: customLeadThumb || sourceMediaUrl || FALLBACK_THUMBS[inputType],
    is_public: false,
    category: (typeof body?.category === 'string' && body.category.trim()) || 'Custom',
    views: 0,
    completion_rate: 0,
    created_at: now,
    updated_at: now,
  };

  try {
    const created = await createReelRecord(row, token);

    if (!user) {
      setSignedCookie(
        res,
        TRIAL_COOKIE_NAME,
        { id: ownerId, used: true, iat: Date.now() },
        1000 * 60 * 60 * 24 * 30
      );
    }

    const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    void runReelGenerationPipeline(created, appUrl, {
      mediaUrls,
      customMovieDefinition,
      width: dims.width,
      height: dims.height,
      aspectRatio: dims.aspectRatio,
      model: preferredModel,
      negativePrompt,
    });

    res.status(201).json({ reel: created, trial_capped_15s: !user });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create reel' });
  }
});

// GET /api/reels/:id/stream — Server-Sent Events stream for live pipeline & JSON assembly
reelsRouter.get('/:id/stream', async (req, res) => {
  const { id } = req.params;
  const user = await resolveUserSession(req);
  const trial = readTrialCookie(req);
  const existing = await getReelBasic(id);

  if (!existing) {
    res.status(404).json({ error: 'Reel not found' });
    return;
  }

  const isOwner =
    (user && existing.user_id === user.id) ||
    (trial && existing.user_id === trial.id) ||
    existing.is_public;

  if (!isOwner) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Emit current snapshot immediately in case stages advanced prior to connect
  res.write(
    `data: ${JSON.stringify({
      reel_id: existing.id,
      user_id: existing.user_id,
      stage: existing.stage,
      pct: existing.pct,
      render_url: existing.render_url,
      movie_definition: existing.movie_definition,
    })}\n\n`
  );

  if (existing.stage === 'ready_to_publish' || existing.stage === 'failed') {
    res.end();
    return;
  }

  const onEvent = (evt: ReelStreamEvent) => {
    res.write(`data: ${JSON.stringify(evt)}\n\n`);
    if (evt.stage === 'ready_to_publish' || evt.stage === 'failed') {
      setTimeout(() => {
        res.end();
      }, 250);
    }
  };

  reelEvents.on(`reel:${id}`, onEvent);

  const heartbeat = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    reelEvents.off(`reel:${id}`, onEvent);
  });
});

// GET /api/reels/:id — single reel + activity trail (owner required)
reelsRouter.get('/:id', async (req, res) => {
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const result = await getUserReelWithActivity(
    req.params.id,
    user.id,
    getBearerToken(req.headers.authorization)
  );
  if (!result) {
    res.status(404).json({ error: 'Reel not found' });
    return;
  }
  res.json(result);
});

// DELETE /api/reels/:id — delete owner reel
reelsRouter.delete('/:id', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const ok = await deleteUserReel(
    req.params.id,
    user.id,
    getBearerToken(req.headers.authorization)
  );
  if (!ok) {
    res.status(404).json({ error: 'Reel not found' });
    return;
  }
  res.json({ deleted: true });
});

// POST /api/reels/:id/publish — flip is_public (owner required)
reelsRouter.post('/:id/publish', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = getBearerToken(req.headers.authorization);
  const found = await getUserReelWithActivity(req.params.id, user.id, token);
  if (!found) {
    res.status(404).json({ error: 'Reel not found' });
    return;
  }

  const nextPublic = !found.reel.is_public;
  const updated = await updateReelRecord(
    req.params.id,
    { is_public: nextPublic, live: nextPublic },
    false,
    token,
    user.id
  );
  res.json({ reel: updated });
});
