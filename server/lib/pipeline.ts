import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  emitReelUpdate,
  findRenderJobByMovieId,
  getBillingSummary,
  getReelBasic,
  insertActivityRecord,
  insertCreditUsage,
  JSON2VIDEO_FREE_CREDIT_CAP,
  updateReelRecord,
  upsertRenderJob,
} from './store';
import { validateExternalMediaUrl } from './auth';
import { getSupabaseServiceClient, isSupabaseConfigured } from './supabase';
import {
  getDeapiApiKey,
  getDeapiJobStatus,
  mirrorDeapiVideoToStorage,
  submitDeapiImageToVideo,
  submitDeapiTextToVideo,
} from './deapi';
import type {
  InputType,
  Json2VideoMovieDefinition,
  Json2VideoScene,
  ReelsRow,
  RenderJobRow,
} from '../types';

const FALLBACK_BACKDROPS: Record<InputType, string> = {
  text: '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
  image: '/src/assets/images/reel_watches_macro_1797486166375.jpg',
  video: '/src/assets/images/reel_architecture_concrete_1797486165816.jpg',
};

const ALL_STUDIO_BACKDROPS = [
  '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
  '/src/assets/images/reel_watches_macro_1797486166375.jpg',
  '/src/assets/images/reel_architecture_concrete_1797486165816.jpg',
  '/src/assets/images/reel_culinary_espresso_1797486165438.jpg',
  '/src/assets/images/reel_botanical_glasshouse_1797486164999.jpg',
];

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

const publicBackdropCache = new Map<string, string>();

async function ensurePublicMediaUrl(mediaAsset: string, appUrl: string): Promise<string> {
  if (!mediaAsset.startsWith('/')) return mediaAsset;

  const cached = publicBackdropCache.get(mediaAsset);
  if (cached) return cached;

  // Upload bundled local asset to public Supabase Storage bucket (`reel-inputs`) so external
  // renderers (JSON2Video) and Groq Vision receive a direct unauthenticated HTTPS URL.
  if (mediaAsset.startsWith('/src/assets/')) {
    const sb = getSupabaseServiceClient();
    if (sb && isSupabaseConfigured()) {
      try {
        const assetsRoot = path.resolve(process.cwd(), 'src', 'assets');
        const resolvedFile = path.resolve(process.cwd(), mediaAsset.slice(1));
        if (resolvedFile.startsWith(assetsRoot + path.sep)) {
          const buf = await fs.readFile(resolvedFile);
          const safeFile = path.basename(resolvedFile).replace(/[^a-zA-Z0-9._-]/g, '_');
          const objectPath = `system-backdrops/${safeFile}`;
          const ext = path.extname(safeFile).toLowerCase();
          const contentType =
            ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
          const { error } = await sb.storage.from('reel-inputs').upload(objectPath, buf, {
            contentType,
            upsert: true,
          });
          if (!error) {
            const publicUrl = sb.storage.from('reel-inputs').getPublicUrl(objectPath).data.publicUrl;
            if (publicUrl) {
              publicBackdropCache.set(mediaAsset, publicUrl);
              return publicUrl;
            }
          } else {
            console.warn('[pipeline:storage]', error.message);
          }
        }
      } catch (err) {
        console.warn('[pipeline:storage]', err instanceof Error ? err.message : String(err));
      }
    }
  }

  const cleanAppUrl = appUrl.replace(/\/$/, '');
  if (cleanAppUrl.startsWith('http') && validateExternalMediaUrl(cleanAppUrl)) {
    return `${cleanAppUrl}${mediaAsset}`;
  }
  return mediaAsset;
}

function buildTemplateScript(prompt: string, inputType: InputType, durationSec: number, tone: string): string {
  const cleanPrompt = prompt.trim() || 'Precision short-form showcase';
  if (inputType === 'video') {
    return `Transcribed narration (${durationSec}s · ${tone}): ${cleanPrompt} — framed with crisp safe-zone captions and frame-accurate pacing.`;
  }
  if (inputType === 'image') {
    return `Visual study (${durationSec}s · ${tone}): ${cleanPrompt}. Smooth Ken-Burns motion reveals material grain and typography without pixel drift.`;
  }
  return `${cleanPrompt} Engineered at sixty frames per second in ${durationSec} seconds with a ${tone.toLowerCase()} cadence.`;
}

let cachedGroqModels: { chatModel: string; visionModel: string | null; fetchedAt: number } | null = null;

async function resolveGroqModels(groqKey: string): Promise<{ chatModel: string; visionModel: string | null }> {
  if (cachedGroqModels && Date.now() - cachedGroqModels.fetchedAt < 5 * 60_000) {
    return { chatModel: cachedGroqModels.chatModel, visionModel: cachedGroqModels.visionModel };
  }

  let chatModel = 'openai/gpt-oss-120b';
  let visionModel: string | null = null;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${groqKey}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: Array<{ id: string }> };
      const ids = (data.data || []).map((m) => m.id);
      const idSet = new Set(ids);

      const preferredChat = [
        'openai/gpt-oss-120b',
        'qwen/qwen3.8-27b',
        'openai/gpt-oss-20b',
        'llama-3.3-70b-versatile',
      ];
      chatModel =
        preferredChat.find((m) => idSet.has(m)) ||
        ids.find((id) => !/whisper|guard|orpheus/i.test(id)) ||
        chatModel;

      const preferredVision = [
        'meta-llama/llama-4-scout-17b-16e-instruct',
        'meta-llama/llama-4-maverick-17b-128e-instruct',
        'qwen/qwen3.8-27b',
      ];
      visionModel = preferredVision.find((m) => idSet.has(m)) || null;
    }
  } catch {
    // Use defaults
  }

  cachedGroqModels = { chatModel, visionModel, fetchedAt: Date.now() };
  return { chatModel, visionModel };
}

async function generateScriptWithGroq(
  prompt: string,
  inputType: InputType,
  durationSec: number,
  tone: string,
  mediaUrl: string | null
): Promise<{ script: string; source: 'groq' | 'template' }> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    return { script: buildTemplateScript(prompt, inputType, durationSec, tone), source: 'template' };
  }

  try {
    // Video mode: attempt Whisper transcription if remote non-SSRF media URL is provided
    if (inputType === 'video' && mediaUrl && mediaUrl.startsWith('http') && validateExternalMediaUrl(mediaUrl)) {
      const mediaRes = await fetch(mediaUrl);
      if (mediaRes.ok) {
        const blob = await mediaRes.blob();
        const form = new FormData();
        form.append('file', blob, 'clip.mp4');
        form.append('model', 'whisper-large-v3');
        const whisperRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${groqKey}` },
          body: form,
        });
        if (whisperRes.ok) {
          const wData = (await whisperRes.json()) as { text?: string };
          if (wData.text?.trim()) {
            return { script: wData.text.trim(), source: 'groq' };
          }
        }
      }
    }

    const { chatModel, visionModel } = await resolveGroqModels(groqKey);

    // Image mode: Vision model if valid external URL & active vision model available
    if (
      inputType === 'image' &&
      visionModel &&
      mediaUrl &&
      mediaUrl.startsWith('http') &&
      validateExternalMediaUrl(mediaUrl)
    ) {
      const visionRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: visionModel,
          temperature: 0.4,
          max_tokens: 180,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: `Write a concise ${durationSec}-second voiceover script in a ${tone} tone describing this image and incorporating: ${prompt}. Return plain narration text only.`,
                },
                { type: 'image_url', image_url: { url: mediaUrl } },
              ],
            },
          ],
        }),
      });
      if (visionRes.ok) {
        const vData = (await visionRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = vData.choices?.[0]?.message?.content?.trim();
        if (text) return { script: text, source: 'groq' };
      } else {
        console.warn('[pipeline:groq:vision]', visionRes.status, await visionRes.text().then((t) => t.slice(0, 160)));
      }
    }

    // Text mode (or fallback for image/video): active Groq chat model
    const chatRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: chatModel,
        temperature: 0.5,
        max_tokens: 1200,
        ...(chatModel.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
        messages: [
          {
            role: 'system',
            content:
              'You write punchy, concrete short-form video narration scripts. Return plain spoken text with no markdown, stage directions, or hashtags.',
          },
          {
            role: 'user',
            content: `Write a ${durationSec}-second narration script (${Math.round(durationSec * 2.3)} words max) in a ${tone} tone for: ${prompt}`,
          },
        ],
      }),
    });

    if (chatRes.ok) {
      const cData = (await chatRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = cData.choices?.[0]?.message?.content?.trim();
      if (text) return { script: text, source: 'groq' };
    } else {
      console.warn('[pipeline:groq:chat]', chatRes.status, await chatRes.text().then((t) => t.slice(0, 160)));
    }
  } catch (err) {
    console.warn('[pipeline:groq]', err instanceof Error ? err.message : String(err));
  }

  return { script: buildTemplateScript(prompt, inputType, durationSec, tone), source: 'template' };
}

function buildFallbackStoryboard(
  title: string,
  prompt: string,
  script: string,
  durationSec: number
): StoryboardBeat[] {
  const targetCount = durationSec >= 24 ? 4 : 3;
  const cleanPrompt = prompt.trim() || title || 'modern design showcase';
  const words = cleanPrompt
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const sentences = script
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const perScene = Math.max(2.5, Math.round((durationSec / targetCount) * 10) / 10);
  const beats: StoryboardBeat[] = [];
  for (let i = 0; i < targetCount; i++) {
    const startIdx = Math.min(words.length, i * 2);
    const slice = words.slice(startIdx, startIdx + 3);
    const query = (slice.length >= 2 ? slice : words.slice(0, 3)).join(' ') || cleanPrompt.slice(0, 40);
    const rawNarration = sentences[i] || sentences[i % Math.max(1, sentences.length)] || cleanPrompt;
    const headlineWords = (slice.length > 0 ? slice : title.split(/\s+/)).slice(0, 3).join(' ').toUpperCase();
    const isLast = i === targetCount - 1;
    const prevSum = beats.reduce((a, b) => a + b.duration, 0);
    const dur = isLast ? Math.max(2.5, Math.round((durationSec - prevSum) * 10) / 10) : perScene;

    beats.push({
      id: `scene_0${i + 1}`,
      headline: headlineWords || `BEAT 0${i + 1}`,
      narration: rawNarration,
      search_query: query,
      duration: dur,
      animation: i % 2 === 0 ? 'ken-burns-in' : 'zoom-out',
      accent_color: i === 0 ? '#818CF8' : '#FAFAFA',
    });
  }
  return beats;
}

async function generateStoryboardWithGroq(params: {
  title: string;
  prompt: string;
  inputType: InputType;
  durationSec: number;
  tone: string;
  mediaUrl: string | null;
}): Promise<{ beats: StoryboardBeat[]; script: string; source: 'groq' | 'template' }> {
  const targetScenes = params.durationSec >= 24 ? 4 : 3;
  const groqKey = process.env.GROQ_API_KEY;

  if (groqKey) {
    try {
      const { chatModel } = await resolveGroqModels(groqKey);
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: chatModel,
          temperature: 0.55,
          max_tokens: 2048,
          ...(chatModel.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are a vertical short-form video director. Return strict JSON: {"scenes":[{"headline":"2-4 UPPERCASE WORDS","narration":"concise spoken sentence","search_query":"2-4 concrete visual photography keywords for stock search","duration":4.5}]}. Create distinct visual search queries per scene so every cut shows a different relevant image.',
            },
            {
              role: 'user',
              content: `Break this ${params.durationSec}-second reel (${targetScenes} scenes total, sum of durations ~${params.durationSec}s) in a "${params.tone}" tone into storyboard JSON. Title: "${params.title}". Brief: "${params.prompt}".`,
            },
          ],
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const rawContent = data.choices?.[0]?.message?.content?.trim() || '';
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as {
            scenes?: Array<{
              headline?: string;
              narration?: string;
              search_query?: string;
              duration?: number;
            }>;
          };
          const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes.slice(0, 5) : [];
          if (rawScenes.length >= 2) {
            const totalRaw = rawScenes.reduce((acc, s) => acc + (Number(s.duration) || 4), 0);
            const scale = params.durationSec / Math.max(1, totalRaw);
            const beats: StoryboardBeat[] = rawScenes.map((sc, idx) => ({
              id: `scene_0${idx + 1}`,
              headline: String(sc.headline || `SCENE 0${idx + 1}`).toUpperCase().slice(0, 32),
              narration: String(sc.narration || params.prompt).trim(),
              search_query: String(sc.search_query || params.prompt).trim().slice(0, 60),
              duration: Math.max(2.5, Math.round((Number(sc.duration) || 4) * scale * 10) / 10),
              animation: idx % 2 === 0 ? 'ken-burns-in' : 'zoom-out',
              accent_color: idx === 0 || idx === rawScenes.length - 1 ? '#818CF8' : '#FAFAFA',
            }));
            const fullScript = beats.map((b) => b.narration).join(' ');
            return { beats, script: fullScript, source: 'groq' };
          }
        }
      } else {
        console.warn('[pipeline:groq:storyboard]', res.status, await res.text().then((t) => t.slice(0, 160)));
      }
    } catch (err) {
      console.warn('[pipeline:groq:storyboard]', err instanceof Error ? err.message : String(err));
    }
  }

  // Fallback to single script generation + deterministic beat splitter
  const { script, source } = await generateScriptWithGroq(
    params.prompt,
    params.inputType,
    params.durationSec,
    params.tone,
    params.mediaUrl
  );
  return {
    beats: buildFallbackStoryboard(params.title, params.prompt, script, params.durationSec),
    script,
    source,
  };
}

async function searchFreeStockCandidates(queryText: string): Promise<Array<{ url: string; source: string }>> {
  const cleanTerms =
    queryText
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 4)
      .join(' ') || 'modern architecture';
  const query = encodeURIComponent(cleanTerms);
  const results: Array<{ url: string; source: string }> = [];

  // 1. Optional Pixabay API
  const pixabayKey = process.env.PIXABAY_API_KEY;
  if (pixabayKey) {
    try {
      const res = await fetch(
        `https://pixabay.com/api/videos/?key=${encodeURIComponent(pixabayKey)}&q=${query}&per_page=5`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          hits?: Array<{ videos?: { large?: { url?: string }; medium?: { url?: string } } }>;
        };
        for (const hit of data.hits || []) {
          const clipUrl = hit.videos?.large?.url || hit.videos?.medium?.url;
          if (clipUrl && validateExternalMediaUrl(clipUrl)) {
            results.push({ url: clipUrl, source: 'pixabay' });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // 2. Openverse free keyless photo search (Creative Commons / Public Domain photography)
  try {
    const ovRes = await fetch(
      `https://api.openverse.org/v1/images/?q=${query}&page_size=8`,
      { headers: { 'User-Agent': 'ReelForgeStudio/1.0' } }
    );
    if (ovRes.ok) {
      const ovData = (await ovRes.json()) as {
        results?: Array<{ url?: string; width?: number; filetype?: string | null }>;
      };
      for (const item of ovData.results || []) {
        const u = item.url;
        if (
          u &&
          validateExternalMediaUrl(u) &&
          !/\.(svg|gif|tiff?)(\?|$)/i.test(u) &&
          (item.width === undefined || item.width >= 640)
        ) {
          results.push({ url: u, source: 'openverse' });
        }
      }
    }
  } catch {
    // ignore
  }

  // 3. Keyless Wikimedia Commons stock search
  if (results.length < 3) {
    try {
      const res = await fetch(
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${query}%20filetype:bitmap&gsrlimit=6&prop=imageinfo&iiprop=url|mime|size&format=json`,
        { headers: { 'User-Agent': 'ReelForgeStudio/1.0' } }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          query?: {
            pages?: Record<
              string,
              { imageinfo?: Array<{ url?: string; mime?: string; width?: number }> }
            >;
          };
        };
        for (const page of Object.values(data.query?.pages || {})) {
          const info = page.imageinfo?.[0];
          if (
            info?.url &&
            (info.mime === 'image/jpeg' || info.mime === 'image/png' || info.mime === 'image/webp') &&
            (info.width || 0) >= 800 &&
            validateExternalMediaUrl(info.url)
          ) {
            results.push({ url: info.url, source: 'wikimedia' });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // 4. NASA Image & Video Library (keyless, fast public-domain imagery)
  if (results.length === 0) {
    try {
      const nasaRes = await fetch(
        `https://images-api.nasa.gov/search?q=${query}&media_type=image&page_size=5`
      );
      if (nasaRes.ok) {
        const nasaData = (await nasaRes.json()) as {
          collection?: { items?: Array<{ links?: Array<{ href?: string; render?: string }> }> };
        };
        for (const item of nasaData.collection?.items || []) {
          const href = item.links?.find((l) => l.render === 'image')?.href || item.links?.[0]?.href;
          if (href && validateExternalMediaUrl(href)) {
            results.push({ url: href, source: 'nasa' });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  return results;
}

async function resolveMultiSceneMedia(params: {
  beats: StoryboardBeat[];
  inputType: InputType;
  uploadedUrls: string[];
  appUrl: string;
}): Promise<StoryboardBeat[]> {
  const usedUrls = new Set<string>();
  const resolvedUploaded = await Promise.all(
    params.uploadedUrls.map((u) => ensurePublicMediaUrl(u, params.appUrl))
  );

  const enriched: StoryboardBeat[] = [];
  for (let i = 0; i < params.beats.length; i++) {
    const beat = params.beats[i];
    let chosenUrl = '';
    let chosenSource = 'studio-backdrop';

    // 1. User-supplied multi-file sequence or scene-specific URL
    if (beat.media_url && validateExternalMediaUrl(beat.media_url)) {
      chosenUrl = await ensurePublicMediaUrl(beat.media_url, params.appUrl);
      chosenSource = 'custom-scene-media';
    } else if (resolvedUploaded.length > 0 && (params.inputType !== 'text' || resolvedUploaded.length > 1)) {
      chosenUrl = resolvedUploaded[i % resolvedUploaded.length];
      chosenSource = 'uploaded-media';
    } else {
      // 2. Query free keyless stock APIs with this beat's specific visual search query
      const candidates = await searchFreeStockCandidates(beat.search_query);
      const uniqueHit = candidates.find((c) => !usedUrls.has(c.url)) || candidates[0];
      if (uniqueHit) {
        chosenUrl = uniqueHit.url;
        chosenSource = uniqueHit.source;
      } else if (resolvedUploaded.length > 0) {
        chosenUrl = resolvedUploaded[i % resolvedUploaded.length];
        chosenSource = 'uploaded-media';
      } else {
        // 3. Cycle across curated 9:16 studio backdrops so each scene varies
        const fallbackLocal = ALL_STUDIO_BACKDROPS[i % ALL_STUDIO_BACKDROPS.length];
        chosenUrl = await ensurePublicMediaUrl(fallbackLocal, params.appUrl);
        chosenSource = 'studio-backdrop';
      }
    }

    usedUrls.add(chosenUrl);
    enriched.push({
      ...beat,
      media_url: chosenUrl,
      media_source: chosenSource,
    });
  }

  return enriched;
}

function inferAspectRatioLabel(w: number, h: number): string {
  const r = w / Math.max(1, h);
  if (Math.abs(r - 9 / 16) < 0.04) return '9:16';
  if (Math.abs(r - 16 / 9) < 0.04) return '16:9';
  if (Math.abs(r - 1) < 0.04) return '1:1';
  if (Math.abs(r - 4 / 5) < 0.04) return '4:5';
  if (Math.abs(r - 4 / 3) < 0.04) return '4:3';
  if (Math.abs(r - 3 / 4) < 0.04) return '3:4';
  return `${w}:${h}`;
}

function buildMovieFromStoryboard(
  reelId: string,
  userId: string,
  beats: StoryboardBeat[],
  appUrl: string,
  options?: {
    width?: number;
    height?: number;
    aspectRatio?: string;
    model?: string;
  }
): Json2VideoMovieDefinition {
  const cleanAppUrl = appUrl.replace(/\/$/, '');
  const webhookUrl = `${cleanAppUrl}/api/webhooks/json2video`;
  const targetWidth = Math.min(3840, Math.max(320, Math.round(options?.width || 1080)));
  const targetHeight = Math.min(3840, Math.max(320, Math.round(options?.height || 1920)));
  const aspectRatio = options?.aspectRatio || inferAspectRatioLabel(targetWidth, targetHeight);
  const baseUnit = Math.min(targetWidth, targetHeight);

  const scenes: Json2VideoScene[] = beats.map((beat, idx) => {
    const mediaUrl = beat.media_url || ALL_STUDIO_BACKDROPS[idx % ALL_STUDIO_BACKDROPS.length];
    const isVideoAsset = /\.(mp4|mov|webm)(\?|$)/i.test(mediaUrl);

    return {
      id: beat.id || `scene_0${idx + 1}`,
      comment: `${beat.search_query} (${beat.media_source || 'media'})`,
      'background-color': idx % 2 === 0 ? '#09090B' : '#101015',
      duration: Math.max(2.5, Number(beat.duration) || 4),
      elements: [
        isVideoAsset
          ? {
              type: 'video',
              src: mediaUrl,
              resize: 'cover',
            }
          : {
              type: 'image',
              src: mediaUrl,
              resize: 'cover',
              zoom: beat.animation === 'zoom-out' ? -2 : 3,
              animation: beat.animation,
            },
        {
          type: 'voice',
          text: beat.narration,
          voice: 'en-US-EmmaMultilingualNeural',
        },
        {
          type: 'text',
          text: beat.headline.toUpperCase().slice(0, 34),
          position: {
            x: Math.round(targetWidth / 2),
            y: Math.round(targetHeight * (idx % 2 === 0 ? 0.44 : 0.47)),
          },
          fontSize: Math.max(32, Math.round(baseUnit * (idx === 0 ? 0.065 : 0.057))),
          color: beat.accent_color || '#FAFAFA',
          start: 0.25,
          duration: Math.max(1.8, (Number(beat.duration) || 4) - 0.5),
        },
      ],
    };
  });

  const isClassicVertical = targetWidth === 1080 && targetHeight === 1920;
  const movie: Json2VideoMovieDefinition = {
    resolution: isClassicVertical ? '1080x1920' : `${targetWidth}x${targetHeight}`,
    width: targetWidth,
    height: targetHeight,
    aspect_ratio: aspectRatio,
    ...(options?.model ? { model: options.model } : {}),
    quality: 'high',
    fps: 60,
    id: reelId,
    'client-data': {
      reel_id: reelId,
      user_id: userId,
    },
    elements: [
      {
        type: 'subtitles',
        language: 'en',
        model: 'default',
        settings: {
          style: 'classic-progressive',
          'font-size': Math.max(28, Math.round(baseUnit * 0.06)),
          position: 'bottom-center',
          'word-color': '#818CF8',
        },
      },
    ],
    scenes,
  };

  if (appUrl && appUrl.startsWith('http') && validateExternalMediaUrl(appUrl)) {
    movie.exports = [
      {
        destinations: [
          {
            type: 'webhook',
            endpoint: webhookUrl,
            'content-type': 'json',
          },
        ],
      },
    ];
  }

  return movie;
}

export async function planReelStoryboard(params: {
  userId: string;
  title: string;
  prompt: string;
  inputType: InputType;
  durationSec: number;
  tone: string;
  mediaUrls: string[];
  appUrl: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
  model?: string;
}): Promise<{
  script: string;
  storyboard: StoryboardBeat[];
  movie_definition: Json2VideoMovieDefinition;
  source: 'groq' | 'template';
}> {
  const firstPublicMedia = params.mediaUrls[0]
    ? await ensurePublicMediaUrl(params.mediaUrls[0], params.appUrl)
    : null;

  const { beats, script, source } = await generateStoryboardWithGroq({
    title: params.title,
    prompt: params.prompt,
    inputType: params.inputType,
    durationSec: params.durationSec,
    tone: params.tone,
    mediaUrl: firstPublicMedia,
  });

  const resolvedBeats = await resolveMultiSceneMedia({
    beats,
    inputType: params.inputType,
    uploadedUrls: params.mediaUrls,
    appUrl: params.appUrl,
  });

  const movie_definition = buildMovieFromStoryboard(
    `draft_${crypto.randomBytes(4).toString('hex')}`,
    params.userId,
    resolvedBeats,
    params.appUrl,
    {
      width: params.width,
      height: params.height,
      aspectRatio: params.aspectRatio,
      model: params.model,
    }
  );

  return { script, storyboard: resolvedBeats, movie_definition, source };
}

function toJson2VideoApiPayload(movie: Json2VideoMovieDefinition): Record<string, unknown> {
  const w = movie.width || 1080;
  const h = movie.height || 1920;
  const isDefaultVertical = w === 1080 && h === 1920;

  return {
    id: movie.id,
    ...(isDefaultVertical
      ? { resolution: 'instagram-story' }
      : { resolution: 'custom', width: w, height: h }),
    quality: movie.quality === 'draft' ? 'low' : 'high',
    'client-data': movie['client-data'],
    elements: movie.elements,
    scenes: movie.scenes.map((scene) => ({
      id: scene.id,
      comment: scene.comment,
      'background-color': scene['background-color'] || '#09090B',
      duration: scene.duration,
      elements: scene.elements.map((el) => {
        if (el.type === 'image') {
          return {
            type: 'image',
            src: el.src,
            resize: el.resize || 'cover',
            zoom: el.zoom ?? 2,
          };
        }
        if (el.type === 'video') {
          return {
            type: 'video',
            src: el.src,
            resize: el.resize || 'cover',
          };
        }
        if (el.type === 'voice') {
          return {
            type: 'voice',
            model: 'azure',
            voice: el.voice || 'en-US-EmmaMultilingualNeural',
            text: el.text,
          };
        }
        if (el.type === 'text') {
          return {
            type: 'text',
            text: el.text,
            position: el.position && el.position.y > h * 0.55 ? 'bottom-center' : 'center-center',
            start: el.start ?? 0.2,
            duration: el.duration,
            settings: {
              'font-size': el.fontSize ?? 64,
              color: el.color || '#FAFAFA',
              'font-weight': '700',
            },
          };
        }
        return el;
      }),
    })),
    ...(movie.exports ? { exports: movie.exports } : {}),
  };
}

export async function finalizeReelSuccess(params: {
  reelId: string;
  jobId: string | null;
  renderUrl: string;
  creditCost: number;
  remainingBalance?: number;
  note?: string;
}) {
  const existing = await updateReelRecord(
    params.reelId,
    {
      pct: 100,
      stage: 'ready_to_publish',
      live: false,
      render_url: params.renderUrl,
    },
    true
  );

  if (!existing) return;

  if (params.jobId) {
    const existingJob = await findRenderJobByMovieId(params.jobId).catch(() => null);
    if (existingJob) {
      await upsertRenderJob({
        ...existingJob,
        status: 'done',
        credit_cost: params.creditCost,
        error_message: null,
        updated_at: new Date().toISOString(),
      });
    }
  }

  const billing = await getBillingSummary(existing.user_id);
  const nextBalance =
    typeof params.remainingBalance === 'number'
      ? params.remainingBalance
      : Math.max(0, Math.min(JSON2VIDEO_FREE_CREDIT_CAP, billing.credits_remaining - params.creditCost));

  await insertCreditUsage({
    id: `cu_${crypto.randomBytes(6).toString('hex')}`,
    user_id: existing.user_id,
    reel_id: existing.id,
    render_job_id: params.jobId,
    credits_used: params.creditCost,
    action: `Video ${existing.movie_definition?.width || 1080}×${existing.movie_definition?.height || 1920} Render (${existing.duration_sec}s)`,
    remaining_account_balance: nextBalance,
    created_at: new Date().toISOString(),
  });

  await insertActivityRecord({
    id: `act_${crypto.randomBytes(6).toString('hex')}`,
    reel_id: existing.id,
    user_id: existing.user_id,
    reel_title: existing.title,
    stage: 'ready_to_publish',
    status: 'completed',
    message:
      params.note ||
      `Render completed and hosted on CDN (${params.creditCost} credits consumed).`,
    duration_ms: 9400,
    created_at: new Date().toISOString(),
  });

  emitReelUpdate({
    reel_id: existing.id,
    user_id: existing.user_id,
    stage: 'ready_to_publish',
    pct: 100,
    job_status: 'done',
    render_url: params.renderUrl,
    movie_definition: existing.movie_definition,
    message: 'Ready to publish',
  });
}

export async function recordRenderFailure(params: {
  reelId: string;
  job: RenderJobRow;
  errorMessage: string;
}) {
  await upsertRenderJob({
    ...params.job,
    status: 'failed',
    error_message: params.errorMessage,
    updated_at: new Date().toISOString(),
  });

  const updated = await updateReelRecord(
    params.reelId,
    {
      stage: 'failed',
      live: false,
    },
    true
  );

  if (updated) {
    await insertActivityRecord({
      id: `act_${crypto.randomBytes(6).toString('hex')}`,
      reel_id: updated.id,
      user_id: updated.user_id,
      reel_title: updated.title,
      stage: 'failed',
      status: 'failed',
      message: params.errorMessage,
      duration_ms: 0,
      created_at: new Date().toISOString(),
    });

    emitReelUpdate({
      reel_id: updated.id,
      user_id: updated.user_id,
      stage: 'failed',
      pct: updated.pct,
      job_status: 'failed',
      error: params.errorMessage,
    });
  }
}

async function pollJson2VideoStatus(
  projectId: string,
  reel: ReelsRow,
  job: RenderJobRow,
  apiKey: string
) {
  let attempts = job.attempts;
  const maxPolls = 24;

  for (let i = 0; i < maxPolls; i++) {
    await new Promise((r) => setTimeout(r, 3500));

    // Stop polling if reel was deleted or webhook already finalized this job
    const stillExists = await getReelBasic(reel.id);
    if (!stillExists) {
      return;
    }
    const latestJob = await findRenderJobByMovieId(projectId);
    if (latestJob && (latestJob.status === 'done' || latestJob.status === 'failed')) {
      return;
    }

    try {
      const res = await fetch(
        `https://api.json2video.com/v2/movies?project=${encodeURIComponent(projectId)}`,
        { headers: { 'x-api-key': apiKey } }
      );
      if (!res.ok) continue;
      const payload = (await res.json()) as {
        success?: boolean;
        movie?: { status?: string; url?: string; message?: string; duration?: number };
        remaining_quota?: { time?: number };
      };

      const st = payload.movie?.status;
      if (st === 'done' && payload.movie?.url) {
        await finalizeReelSuccess({
          reelId: reel.id,
          jobId: projectId,
          renderUrl: payload.movie.url,
          creditCost: Math.max(1, Math.round(payload.movie.duration || reel.duration_sec)),
          remainingBalance: payload.remaining_quota?.time,
        });
        return;
      }

      if (st === 'error' || st === 'failed') {
        attempts += 1;
        const msg = payload.movie?.message || 'JSON2Video render failed.';
        if (attempts >= 3) {
          await recordRenderFailure({
            reelId: reel.id,
            job: { ...job, attempts },
            errorMessage: msg,
          });
          return;
        }
        await upsertRenderJob({ ...job, attempts, error_message: msg, updated_at: new Date().toISOString() });
      } else {
        const nextPct = Math.min(95, 65 + Math.round((i / maxPolls) * 30));
        await updateReelRecord(reel.id, { pct: nextPct }, true);
        emitReelUpdate({
          reel_id: reel.id,
          user_id: reel.user_id,
          stage: 'render',
          pct: nextPct,
          job_status: 'rendering',
        });
      }
    } catch {
      // transient poll error; continue
    }
  }
}

async function pollDeapiJobStatus(
  requestId: string,
  reel: ReelsRow,
  job: RenderJobRow,
  apiKey: string,
  modelSlug: string
) {
  const maxPolls = 30; // ~240 seconds max at polite 8s intervals

  for (let i = 0; i < maxPolls; i++) {
    await new Promise((r) => setTimeout(r, 8000));

    const stillExists = await getReelBasic(reel.id);
    if (!stillExists) return;

    const latestJob = await findRenderJobByMovieId(requestId);
    if (latestJob && (latestJob.status === 'done' || latestJob.status === 'failed')) {
      return;
    }

    try {
      const res = await getDeapiJobStatus(apiKey, requestId);
      if (res.status === 'done' && res.resultUrl) {
        const permanentUrl = await mirrorDeapiVideoToStorage(res.resultUrl, reel.id);

        // Update scene 1 in movie_definition to reference the generated AI video clip
        const updatedMovie: Json2VideoMovieDefinition = {
          ...stillExists.movie_definition,
          scenes: (stillExists.movie_definition?.scenes || []).map((sc, idx) =>
            idx === 0
              ? {
                  ...sc,
                  comment: `deAPI AI video (${modelSlug})`,
                  elements: [
                    { type: 'video', src: permanentUrl, resize: 'cover' },
                    ...(sc.elements || []).filter((e) => e.type !== 'image' && e.type !== 'video'),
                  ],
                }
              : sc
          ),
        };
        await updateReelRecord(reel.id, { movie_definition: updatedMovie }, true);

        await finalizeReelSuccess({
          reelId: reel.id,
          jobId: requestId,
          renderUrl: permanentUrl,
          creditCost: Math.max(1, reel.duration_sec),
          note: `AI video synthesized via deAPI (${modelSlug}) and saved to CDN.`,
        });
        return;
      }

      if (res.status === 'error') {
        await recordRenderFailure({
          reelId: reel.id,
          job: { ...job, attempts: job.attempts + 1 },
          errorMessage: res.errorMessage || `deAPI ${modelSlug} video generation failed.`,
        });
        return;
      }

      const nextPct = Math.min(96, 65 + Math.round((i / maxPolls) * 30));
      await updateReelRecord(reel.id, { pct: nextPct }, true);
      emitReelUpdate({
        reel_id: reel.id,
        user_id: reel.user_id,
        stage: 'render',
        pct: nextPct,
        job_status: 'rendering',
        message: `Synthesizing AI video via deAPI (${modelSlug})...`,
      });
    } catch {
      // transient poll error; keep polling
    }
  }

  await recordRenderFailure({
    reelId: reel.id,
    job: { ...job, attempts: job.attempts + 1 },
    errorMessage: `deAPI render timed out waiting for ${modelSlug} result.`,
  });
}

export async function runReelGenerationPipeline(
  reel: ReelsRow,
  appUrl: string,
  options?: {
    mediaUrls?: string[];
    customMovieDefinition?: Json2VideoMovieDefinition;
    width?: number;
    height?: number;
    aspectRatio?: string;
    model?: string;
    negativePrompt?: string;
  }
): Promise<void> {
  try {
    const rawMediaList = [
      ...(options?.mediaUrls || []),
      ...(reel.source_media_url ? [reel.source_media_url] : []),
    ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);

    let movieDefinition: Json2VideoMovieDefinition;
    let script = reel.script;
    let thumbnailUrl = reel.thumbnail_url;
    let statusSummary = 'custom-storyboard';

    // If user already drafted & customized a multi-scene storyboard, preserve their scenes directly
    if (options?.customMovieDefinition && Array.isArray(options.customMovieDefinition.scenes) && options.customMovieDefinition.scenes.length > 0) {
      emitReelUpdate({
        reel_id: reel.id,
        user_id: reel.user_id,
        stage: 'composition',
        pct: 40,
        message: 'Validating customized storyboard & resolving public media URLs...',
      });

      const resolvedScenes: Json2VideoScene[] = [];
      for (const sc of options.customMovieDefinition.scenes.slice(0, 8)) {
        const nextElements = [];
        for (const el of sc.elements || []) {
          if ((el.type === 'image' || el.type === 'video') && el.src) {
            const pub = await ensurePublicMediaUrl(el.src, appUrl);
            if (!thumbnailUrl || thumbnailUrl.startsWith('/src/')) thumbnailUrl = pub;
            nextElements.push({ ...el, src: pub });
          } else {
            nextElements.push(el);
          }
        }
        resolvedScenes.push({ ...sc, elements: nextElements });
      }

      const voiceLines = resolvedScenes
        .flatMap((s) => s.elements)
        .filter((e) => e.type === 'voice' && e.text)
        .map((e) => e.text as string);
      script = voiceLines.join(' ') || script || reel.prompt;

      movieDefinition = {
        ...options.customMovieDefinition,
        id: reel.id,
        'client-data': { reel_id: reel.id, user_id: reel.user_id },
        scenes: resolvedScenes,
      };
      if (appUrl && appUrl.startsWith('http') && validateExternalMediaUrl(appUrl)) {
        const cleanAppUrl = appUrl.replace(/\/$/, '');
        movieDefinition.exports = [
          {
            destinations: [
              { type: 'webhook', endpoint: `${cleanAppUrl}/api/webhooks/json2video`, 'content-type': 'json' },
            ],
          },
        ];
      }

      await updateReelRecord(
        reel.id,
        {
          script,
          movie_definition: movieDefinition,
          thumbnail_url: thumbnailUrl,
          pct: 60,
          stage: 'render',
        },
        true
      );
      await insertActivityRecord({
        id: `act_${crypto.randomBytes(6).toString('hex')}`,
        reel_id: reel.id,
        user_id: reel.user_id,
        reel_title: reel.title,
        stage: 'composition',
        status: 'completed',
        message: `Compiled ${resolvedScenes.length}-scene custom storyboard.`,
        duration_ms: 350,
        created_at: new Date().toISOString(),
      });
    } else {
      // STAGE 1: Multi-scene AI Storyboard Director (0 -> 30%)
      emitReelUpdate({
        reel_id: reel.id,
        user_id: reel.user_id,
        stage: 'script',
        pct: 12,
        message: 'Directing multi-scene storyboard via Groq...',
      });

      const firstMedia = rawMediaList[0] ? await ensurePublicMediaUrl(rawMediaList[0], appUrl) : null;
      const storyboard = await generateStoryboardWithGroq({
        title: reel.title,
        prompt: reel.prompt,
        inputType: reel.input_type,
        durationSec: reel.duration_sec,
        tone: reel.tone,
        mediaUrl: firstMedia,
      });
      script = storyboard.script;

      await updateReelRecord(reel.id, { script, pct: 30, stage: 'composition' }, true);
      await insertActivityRecord({
        id: `act_${crypto.randomBytes(6).toString('hex')}`,
        reel_id: reel.id,
        user_id: reel.user_id,
        reel_title: reel.title,
        stage: 'script',
        status: 'completed',
        message:
          storyboard.source === 'groq'
            ? `Compiled ${storyboard.beats.length}-scene storyboard via Groq API.`
            : `Compiled ${storyboard.beats.length}-scene structured storyboard.`,
        duration_ms: 520,
        created_at: new Date().toISOString(),
      });

      emitReelUpdate({
        reel_id: reel.id,
        user_id: reel.user_id,
        stage: 'composition',
        pct: 38,
        message: 'Matching free stock visuals & uploaded clips to each scene...',
      });

      // STAGE 2: Multi-scene Stock / Upload Composition (30 -> 60%)
      const resolvedBeats = await resolveMultiSceneMedia({
        beats: storyboard.beats,
        inputType: reel.input_type,
        uploadedUrls: rawMediaList,
        appUrl,
      });
      statusSummary = Array.from(new Set(resolvedBeats.map((b) => b.media_source || 'stock'))).join('+');
      const leadVisual = resolvedBeats.find((b) => b.media_url && !b.media_url.endsWith('.mp4'))?.media_url;
      if (leadVisual) thumbnailUrl = leadVisual;

      movieDefinition = buildMovieFromStoryboard(reel.id, reel.user_id, resolvedBeats, appUrl, {
        width: options?.width ?? reel.movie_definition?.width,
        height: options?.height ?? reel.movie_definition?.height,
        aspectRatio: options?.aspectRatio ?? reel.movie_definition?.aspect_ratio,
        model: options?.model ?? reel.movie_definition?.model,
      });

      await updateReelRecord(
        reel.id,
        {
          movie_definition: movieDefinition,
          thumbnail_url: thumbnailUrl,
          pct: 60,
          stage: 'render',
        },
        true
      );
    }

    emitReelUpdate({
      reel_id: reel.id,
      user_id: reel.user_id,
      stage: 'render',
      pct: 60,
      job_status: 'queued',
      movie_definition: movieDefinition,
      message: `Assembled ${movieDefinition.scenes.length} scenes (${statusSummary}) and queued for rendering.`,
    });

    // STAGE 3: Render (60 -> 95%)
    const deapiKey = getDeapiApiKey();
    if (deapiKey) {
      const cleanAppUrl = appUrl.replace(/\/$/, '');
      const webhookUrl =
        cleanAppUrl.startsWith('https://') && validateExternalMediaUrl(cleanAppUrl)
          ? `${cleanAppUrl}/api/webhooks/deapi`
          : undefined;

      const targetW = options?.width ?? movieDefinition.width ?? 1080;
      const targetH = options?.height ?? movieDefinition.height ?? 1920;
      const targetRatio =
        options?.aspectRatio ||
        movieDefinition.aspect_ratio ||
        inferAspectRatioLabel(targetW, targetH);
      const orientationCue =
        targetW > targetH
          ? `Widescreen ${targetRatio} cinematic`
          : targetW === targetH
            ? `Square ${targetRatio} centered`
            : `Vertical ${targetRatio} cinematic`;

      const sceneVisualHints = movieDefinition.scenes
        .map((sc) => sc.comment || sc.elements.find((e) => e.type === 'text')?.text || '')
        .filter(Boolean)
        .slice(0, 3)
        .join(', ');

      const aiVideoPrompt = [
        reel.prompt.trim(),
        sceneVisualHints ? `Visual progression: ${sceneVisualHints}.` : '',
        `${orientationCue} composition, ${reel.tone} aesthetic, smooth camera motion, high detail.`,
      ]
        .filter(Boolean)
        .join(' ');

      const firstImageSrc =
        rawMediaList.find((u) => !/\.(mp4|mov|webm)(\?|$)/i.test(u)) ||
        movieDefinition.scenes
          .flatMap((s) => s.elements)
          .find((e) => e.type === 'image' && e.src)?.src;

      const preferredModel = options?.model || movieDefinition.model;
      const negPrompt =
        options?.negativePrompt?.trim() ||
        'blurry, distorted, low quality, watermark, static frame, jitter';

      try {
        const useImg2Video = reel.input_type === 'image' && Boolean(firstImageSrc);
        const submission = useImg2Video && firstImageSrc
          ? await submitDeapiImageToVideo({
              apiKey: deapiKey,
              imageUrl: firstImageSrc,
              prompt: aiVideoPrompt,
              negativePrompt: negPrompt,
              durationSec: reel.duration_sec,
              width: targetW,
              height: targetH,
              modelSlug: preferredModel,
              webhookUrl,
            })
          : await submitDeapiTextToVideo({
              apiKey: deapiKey,
              prompt: aiVideoPrompt,
              negativePrompt: negPrompt,
              durationSec: reel.duration_sec,
              width: targetW,
              height: targetH,
              modelSlug: preferredModel,
              webhookUrl,
            });

        const job: RenderJobRow = {
          id: `job_${crypto.randomBytes(6).toString('hex')}`,
          reel_id: reel.id,
          user_id: reel.user_id,
          json2video_movie_id: submission.requestId,
          status: 'rendering',
          attempts: 1,
          error_message: null,
          credit_cost: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        await upsertRenderJob(job);

        await insertActivityRecord({
          id: `act_${crypto.randomBytes(6).toString('hex')}`,
          reel_id: reel.id,
          user_id: reel.user_id,
          reel_title: reel.title,
          stage: 'render',
          status: 'in_progress',
          message: `Submitted ${useImg2Video ? 'image-to-video' : 'text-to-video'} job to deAPI (${submission.modelSlug}, ${submission.width}×${submission.height} @ ${submission.fps}fps).`,
          duration_ms: 400,
          created_at: new Date().toISOString(),
        });

        emitReelUpdate({
          reel_id: reel.id,
          user_id: reel.user_id,
          stage: 'render',
          pct: 68,
          job_status: 'rendering',
          message: `Rendering AI video via deAPI (${submission.modelSlug})...`,
        });

        void pollDeapiJobStatus(submission.requestId, reel, job, deapiKey, submission.modelSlug);
        return;
      } catch (deapiErr) {
        const errMsg =
          deapiErr instanceof Error ? deapiErr.message : 'deAPI submission failed.';
        console.warn('[pipeline:deapi]', errMsg);
        const failJob: RenderJobRow = {
          id: `job_${crypto.randomBytes(6).toString('hex')}`,
          reel_id: reel.id,
          user_id: reel.user_id,
          json2video_movie_id: reel.id,
          status: 'failed',
          attempts: 1,
          error_message: errMsg,
          credit_cost: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        await upsertRenderJob(failJob);
        await recordRenderFailure({ reelId: reel.id, job: failJob, errorMessage: errMsg });
        return;
      }
    }

    const j2vKey = process.env.JSON2VIDEO_API_KEY;
    if (j2vKey) {
      let submittedProjectId: string | null = null;
      let lastError = 'Failed to submit job to JSON2Video.';
      const j2vPayload = toJson2VideoApiPayload(movieDefinition);

      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const res = await fetch('https://api.json2video.com/v2/movies', {
            method: 'POST',
            headers: {
              'x-api-key': j2vKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(j2vPayload),
          });
          const body = (await res.json()) as { success?: boolean; project?: string; message?: string };
          if (res.ok && body.success && body.project) {
            submittedProjectId = body.project;
            break;
          }
          lastError = body.message || `JSON2Video HTTP ${res.status}`;
          console.warn('[pipeline:json2video]', attempt, res.status, lastError);
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Network error calling JSON2Video';
        }
      }

      const job: RenderJobRow = {
        id: `job_${crypto.randomBytes(6).toString('hex')}`,
        reel_id: reel.id,
        user_id: reel.user_id,
        json2video_movie_id: submittedProjectId || reel.id,
        status: submittedProjectId ? 'rendering' : 'failed',
        attempts: submittedProjectId ? 1 : 3,
        error_message: submittedProjectId ? null : lastError,
        credit_cost: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      await upsertRenderJob(job);

      if (!submittedProjectId) {
        await recordRenderFailure({ reelId: reel.id, job, errorMessage: lastError });
        return;
      }

      emitReelUpdate({
        reel_id: reel.id,
        user_id: reel.user_id,
        stage: 'render',
        pct: 68,
        job_status: 'rendering',
      });

      void pollJson2VideoStatus(submittedProjectId, reel, job, j2vKey);
      return;
    }

    // Graceful degradation: DEAPI_API_KEY and JSON2VIDEO_API_KEY missing -> simulate render timer cleanly
    const simMovieId = `j2v_sim_${crypto.randomBytes(4).toString('hex')}`;
    const simJob: RenderJobRow = {
      id: `job_${crypto.randomBytes(6).toString('hex')}`,
      reel_id: reel.id,
      user_id: reel.user_id,
      json2video_movie_id: simMovieId,
      status: 'rendering',
      attempts: 1,
      error_message: null,
      credit_cost: reel.duration_sec,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    await upsertRenderJob(simJob);

    for (const stepPct of [72, 84, 94]) {
      await new Promise((r) => setTimeout(r, 420));
      await updateReelRecord(reel.id, { pct: stepPct }, true);
      emitReelUpdate({
        reel_id: reel.id,
        user_id: reel.user_id,
        stage: 'render',
        pct: stepPct,
        job_status: 'rendering',
      });
    }

    await new Promise((r) => setTimeout(r, 380));
    await finalizeReelSuccess({
      reelId: reel.id,
      jobId: simMovieId,
      renderUrl: `/renders/${reel.id}.mp4`,
      creditCost: reel.duration_sec,
      note: 'Simulated JSON2Video render complete (set JSON2VIDEO_API_KEY for live cloud MP4 renders).',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected pipeline failure';
    await updateReelRecord(reel.id, { stage: 'failed', live: false }, true);
    await insertActivityRecord({
      id: `act_${crypto.randomBytes(6).toString('hex')}`,
      reel_id: reel.id,
      user_id: reel.user_id,
      reel_title: reel.title,
      stage: 'failed',
      status: 'failed',
      message: msg,
      duration_ms: 0,
      created_at: new Date().toISOString(),
    });
    emitReelUpdate({
      reel_id: reel.id,
      user_id: reel.user_id,
      stage: 'failed',
      pct: reel.pct,
      job_status: 'failed',
      error: msg,
    });
  }
}
