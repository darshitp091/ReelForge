import crypto from 'node:crypto';
import { Router } from 'express';
import {
  createSchedule,
  createTemplate,
  deleteSchedule,
  deleteTemplate,
  getBillingSummary,
  getPublicReelById,
  getUserMonthlyReelCount,
  listPublicGallery,
  listSchedules,
  listTemplates,
  listUserActivity,
  listUserReels,
  updateSchedule,
  updateTemplate,
} from '../lib/store';
import { resolveUserSession, verifySameOriginMutation } from '../lib/auth';
import type { InputType, SocialPlatform } from '../types';

export const studioRouter = Router();

function getBearerToken(authHeader?: string): string | undefined {
  return authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
}

// Public Gallery: GET /api/gallery
studioRouter.get('/gallery', async (req, res) => {
  const result = await listPublicGallery({
    inputType: typeof req.query.input_type === 'string' ? req.query.input_type : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 24,
  });
  res.json(result);
});

// Public Gallery single item: GET /api/gallery/:id
studioRouter.get('/gallery/:id', async (req, res) => {
  const item = await getPublicReelById(req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Public gallery reel not found' });
    return;
  }
  res.json({ reel: item });
});

// GET /api/activity — recent activity feed for signed-in user
studioRouter.get('/activity', async (req, res) => {
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const items = await listUserActivity(user.id, getBearerToken(req.headers.authorization));
  res.json({ items });
});

// GET /api/schedule
studioRouter.get('/schedule', async (req, res) => {
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const items = await listSchedules(user.id, getBearerToken(req.headers.authorization));
  res.json({ items });
});

// POST /api/schedule
studioRouter.post('/schedule', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const body = req.body as {
    reel_id?: string;
    reel_title?: string;
    platform?: SocialPlatform;
    scheduled_at?: string;
    status?: 'scheduled' | 'published' | 'draft';
    caption?: string;
    hashtags?: string[];
  };

  if (!body?.reel_id || !body?.scheduled_at) {
    res.status(400).json({ error: 'reel_id and scheduled_at are required' });
    return;
  }

  try {
    const created = await createSchedule(
      {
        id: `sch_${crypto.randomBytes(5).toString('hex')}`,
        user_id: user.id,
        reel_id: body.reel_id,
        reel_title: body.reel_title || 'Scheduled Reel',
        platform: body.platform || 'Instagram Reels',
        scheduled_at: body.scheduled_at,
        status: body.status || 'scheduled',
        caption: body.caption || '',
        hashtags: Array.isArray(body.hashtags) ? body.hashtags : ['#reelforge'],
        created_at: new Date().toISOString(),
      },
      getBearerToken(req.headers.authorization)
    );
    res.status(201).json({ item: created });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create schedule' });
  }
});

// PATCH /api/schedule/:id
studioRouter.patch('/schedule/:id', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const body = req.body as Partial<{
    reel_title: string;
    platform: SocialPlatform;
    scheduled_at: string;
    status: 'scheduled' | 'published' | 'draft';
    caption: string;
    hashtags: string[];
  }>;

  const patch: Record<string, unknown> = {};
  if (typeof body?.reel_title === 'string') patch.reel_title = body.reel_title.trim().slice(0, 140);
  if (
    body?.platform === 'Instagram Reels' ||
    body?.platform === 'TikTok' ||
    body?.platform === 'YouTube Shorts'
  ) {
    patch.platform = body.platform;
  }
  if (typeof body?.scheduled_at === 'string') patch.scheduled_at = body.scheduled_at;
  if (body?.status === 'scheduled' || body?.status === 'published' || body?.status === 'draft') {
    patch.status = body.status;
  }
  if (typeof body?.caption === 'string') patch.caption = body.caption.slice(0, 500);
  if (Array.isArray(body?.hashtags)) {
    patch.hashtags = body.hashtags.filter((h): h is string => typeof h === 'string').slice(0, 20);
  }

  const updated = await updateSchedule(
    req.params.id,
    user.id,
    patch,
    getBearerToken(req.headers.authorization)
  );
  if (!updated) {
    res.status(404).json({ error: 'Schedule item not found' });
    return;
  }
  res.json({ item: updated });
});

// DELETE /api/schedule/:id
studioRouter.delete('/schedule/:id', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const ok = await deleteSchedule(
    req.params.id,
    user.id,
    getBearerToken(req.headers.authorization)
  );
  if (!ok) {
    res.status(404).json({ error: 'Schedule item not found' });
    return;
  }
  res.json({ deleted: true });
});

// GET /api/templates
studioRouter.get('/templates', async (req, res) => {
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const items = await listTemplates(user.id, getBearerToken(req.headers.authorization));
  res.json({ items });
});

// POST /api/templates
studioRouter.post('/templates', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const body = req.body as {
    name?: string;
    description?: string;
    input_type?: InputType;
    duration_sec?: number;
    tone?: string;
    preset_prompt?: string;
    scene_count?: number;
    default_palette?: string[];
  };

  if (!body?.name?.trim()) {
    res.status(400).json({ error: 'Template name is required' });
    return;
  }

  try {
    const created = await createTemplate(
      {
        id: `tpl_${crypto.randomBytes(5).toString('hex')}`,
        user_id: user.id,
        name: body.name.trim(),
        description: body.description?.trim() || '',
        input_type: body.input_type || 'text',
        duration_sec: Math.min(120, Math.max(6, Number(body.duration_sec) || 15)),
        tone: body.tone || 'Editorial Precision',
        preset_prompt: body.preset_prompt || '',
        scene_count: body.scene_count || 3,
        default_palette: body.default_palette || ['#050505', '#D4FF38', '#FAFAFA'],
        usage_count: 0,
        created_at: new Date().toISOString(),
      },
      getBearerToken(req.headers.authorization)
    );
    res.status(201).json({ item: created });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create template' });
  }
});

// PATCH /api/templates/:id
studioRouter.patch('/templates/:id', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const body = req.body as Partial<{
    name: string;
    description: string;
    input_type: InputType;
    duration_sec: number;
    tone: string;
    preset_prompt: string;
    scene_count: number;
    default_palette: string[];
  }>;

  const patch: Record<string, unknown> = {};
  if (typeof body?.name === 'string' && body.name.trim()) patch.name = body.name.trim().slice(0, 100);
  if (typeof body?.description === 'string') patch.description = body.description.trim().slice(0, 400);
  if (body?.input_type === 'text' || body?.input_type === 'image' || body?.input_type === 'video') {
    patch.input_type = body.input_type;
  }
  if (typeof body?.duration_sec === 'number' && Number.isFinite(body.duration_sec)) {
    patch.duration_sec = Math.min(120, Math.max(6, Math.round(body.duration_sec)));
  }
  if (typeof body?.tone === 'string' && body.tone.trim()) patch.tone = body.tone.trim().slice(0, 60);
  if (typeof body?.preset_prompt === 'string') patch.preset_prompt = body.preset_prompt.slice(0, 1000);
  if (typeof body?.scene_count === 'number' && Number.isFinite(body.scene_count)) {
    patch.scene_count = Math.min(12, Math.max(1, Math.round(body.scene_count)));
  }
  if (Array.isArray(body?.default_palette)) {
    patch.default_palette = body.default_palette
      .filter((c): c is string => typeof c === 'string')
      .slice(0, 5);
  }

  const updated = await updateTemplate(
    req.params.id,
    user.id,
    patch,
    getBearerToken(req.headers.authorization)
  );
  if (!updated) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }
  res.json({ item: updated });
});

// DELETE /api/templates/:id
studioRouter.delete('/templates/:id', async (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const ok = await deleteTemplate(
    req.params.id,
    user.id,
    getBearerToken(req.headers.authorization)
  );
  if (!ok) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }
  res.json({ deleted: true });
});

// GET /api/analytics/summary
studioRouter.get('/analytics/summary', async (req, res) => {
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const range = (req.query.range as string) || '30d';
  const platform = (req.query.platform as string) || 'All';
  const mult = range === '7d' ? 0.35 : range === '90d' ? 2.4 : 1;
  const platFactor =
    platform === 'Instagram Reels'
      ? 0.48
      : platform === 'TikTok'
        ? 0.34
        : platform === 'YouTube Shorts'
          ? 0.18
          : 1;

  const { items: userReels } = await listUserReels(
    user.id,
    { limit: 100 },
    getBearerToken(req.headers.authorization)
  );

  const textCount = userReels.filter((r) => r.input_type === 'text').length;
  const imageCount = userReels.filter((r) => r.input_type === 'image').length;
  const videoCount = userReels.filter((r) => r.input_type === 'video').length;
  const totalCount = Math.max(1, textCount + imageCount + videoCount);

  res.json({
    range,
    platform,
    labels: ['Nov 10', 'Nov 17', 'Nov 24', 'Dec 01', 'Dec 08', 'Dec 15'],
    reelsCreated: [14, 19, 24, 21, 31, 38].map((v) => Math.max(1, Math.round(v * mult * platFactor))),
    viewsByDay: [42100, 58400, 71200, 68900, 96400, 128600].map((v) =>
      Math.round(v * mult * platFactor)
    ),
    contentSplit: {
      labels: ['Text Prompt', 'Image Sequence', 'Video Cut'],
      values: [
        Math.round((textCount / totalCount) * 100),
        Math.round((imageCount / totalCount) * 100),
        Math.round((videoCount / totalCount) * 100),
      ],
    },
  });
});

// GET /api/billing/usage — credit usage vs JSON2Video 600-credit ceiling + monthly plan cap
studioRouter.get('/billing/usage', async (req, res) => {
  const user = await resolveUserSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = getBearerToken(req.headers.authorization);
  const summary = await getBillingSummary(user.id, token);
  const monthlyReelsCount = await getUserMonthlyReelCount(user.id, token);

  res.json({
    ...summary,
    plan_name: user.plan.charAt(0).toUpperCase() + user.plan.slice(1),
    monthly_reels_used: monthlyReelsCount,
    monthly_reels_cap: user.monthly_cap_reels,
    reset_date: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString(),
  });
});
