import { EventEmitter } from 'node:events';
import { getSupabaseAnonClient, getSupabaseServiceClient, isSupabaseConfigured } from './supabase';
import type {
  ActivityRow,
  CreditUsageRow,
  Json2VideoMovieDefinition,
  PipelineStage,
  ReelsRow,
  RenderJobRow,
  ScheduleRow,
  TemplateRow,
} from '../types';

export const DEFAULT_DEMO_USER_ID = 'usr_demo_maya';
export const JSON2VIDEO_FREE_CREDIT_CAP = 600;

export const reelEvents = new EventEmitter();
reelEvents.setMaxListeners(100);

export interface ReelStreamEvent {
  reel_id: string;
  user_id: string;
  stage: PipelineStage;
  pct: number;
  job_status?: string;
  render_url?: string | null;
  movie_definition?: Json2VideoMovieDefinition;
  error?: string | null;
  message?: string;
}

export function emitReelUpdate(event: ReelStreamEvent) {
  reelEvents.emit(`reel:${event.reel_id}`, event);
  reelEvents.emit(`user:${event.user_id}`, event);
}

// Seeded fallback store when Supabase env vars are not configured yet (before Prompt 3)
const SEED_MOVIE: Json2VideoMovieDefinition = {
  resolution: 'instagram-story',
  width: 1080,
  height: 1920,
  quality: 'high',
  fps: 60,
  elements: [
    {
      type: 'subtitles',
      language: 'en',
      model: 'default',
      settings: {
        style: 'classic-progressive',
        'font-size': 68,
        position: 'bottom-center',
        'word-color': '#FAFAFA',
      },
    },
  ],
  scenes: [
    {
      id: 'scene_01_hook',
      comment: 'Cold open architectural frame with deterministic kinetic title',
      'background-color': '#050505',
      duration: 5,
      elements: [
        {
          type: 'image',
          src: '/src/assets/images/reel_architecture_concrete_1797486165816.jpg',
          resize: 'cover',
          zoom: 3,
          animation: 'ken-burns-in',
        },
        {
          type: 'voice',
          text: 'Board-formed concrete meets golden-hour shadow. Three volumes carved into limestone.',
          voice: 'en-US-EmmaMultilingualNeural',
        },
        {
          type: 'text',
          text: 'BRUTALIST LIGHT',
          position: { x: 540, y: 860 },
          fontSize: 78,
          color: '#FAFAFA',
          start: 0.3,
          duration: 4.4,
        },
      ],
    },
    {
      id: 'scene_02_precision',
      comment: 'Precision close-up beat',
      'background-color': '#0B0B0D',
      duration: 5,
      elements: [
        {
          type: 'image',
          src: '/src/assets/images/reel_watches_macro_1797486166375.jpg',
          resize: 'cover',
          zoom: 2,
          animation: 'zoom-out',
        },
        {
          type: 'text',
          text: 'ZERO FRAME DRIFT',
          position: { x: 540, y: 860 },
          fontSize: 74,
          color: '#FAFAFA',
          start: 0.25,
          duration: 4.4,
        },
      ],
    },
  ],
};

const memReels: ReelsRow[] = [
  {
    id: 'reel_01',
    user_id: DEFAULT_DEMO_USER_ID,
    title: 'Calibre 09 Titanium Launch Teaser',
    input_type: 'image',
    prompt: 'Luxury macro chronograph reveal with sharp typographic specs.',
    tone: 'Editorial Precision',
    duration_sec: 15,
    source_media_url: '/src/assets/images/reel_watches_macro_1797486166375.jpg',
    pct: 100,
    stage: 'ready_to_publish',
    live: false,
    script: 'Brushed grade-5 titanium meets a 60Hz mechanical sweep. Built to exact tolerances.',
    movie_definition: {
      ...SEED_MOVIE,
      scenes: [
        {
          id: 'sc_watch_1',
          duration: 7.5,
          elements: [
            {
              type: 'image',
              src: '/src/assets/images/reel_watches_macro_1797486166375.jpg',
              resize: 'cover',
              zoom: 3,
              animation: 'ken-burns-in',
            },
            {
              type: 'voice',
              text: 'Brushed grade-5 titanium meets a sixty-hertz sweep.',
              voice: 'en-US-EmmaMultilingualNeural',
            },
            {
              type: 'text',
              text: 'CALIBRE 09 TITANIUM',
              position: { x: 540, y: 860 },
              fontSize: 72,
              color: '#F5F7FA',
              start: 0.3,
              duration: 6.5,
            },
          ],
        },
        {
          id: 'sc_watch_2',
          duration: 7.5,
          elements: [
            {
              type: 'image',
              src: '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
              resize: 'cover',
              zoom: 2,
            },
            {
              type: 'text',
              text: 'SWISS CHRONOGRAPHY',
              position: { x: 540, y: 880 },
              fontSize: 70,
              color: '#F5F7FA',
              start: 0.2,
              duration: 6.5,
            },
          ],
        },
      ],
    },
    render_url: '/renders/reel_01_calibre09.mp4',
    thumbnail_url: '/src/assets/images/reel_watches_macro_1797486166375.jpg',
    is_public: true,
    category: 'Product Launch',
    views: 148200,
    completion_rate: 78.4,
    created_at: '2026-12-16T14:20:00Z',
    updated_at: '2026-12-16T14:22:00Z',
  },
  {
    id: 'reel_02',
    user_id: DEFAULT_DEMO_USER_ID,
    title: 'Mallorca Travertine Residence Tour',
    input_type: 'video',
    prompt: 'Architectural walkthrough reel paced to golden hour cuts.',
    tone: 'Calm Editorial',
    duration_sec: 14,
    source_media_url: '/src/assets/images/reel_architecture_concrete_1797486165816.jpg',
    pct: 100,
    stage: 'ready_to_publish',
    live: false,
    script: 'Board-formed concrete meets golden-hour Mediterranean shadow.',
    movie_definition: SEED_MOVIE,
    render_url: '/renders/reel_02_mallorca.mp4',
    thumbnail_url: '/src/assets/images/reel_architecture_concrete_1797486165816.jpg',
    is_public: true,
    category: 'Architecture',
    views: 94500,
    completion_rate: 82.1,
    created_at: '2026-12-15T19:05:00Z',
    updated_at: '2026-12-15T19:07:00Z',
  },
  {
    id: 'reel_03',
    user_id: DEFAULT_DEMO_USER_ID,
    title: 'Single-Origin Extraction Breakdown',
    input_type: 'text',
    prompt: 'Atmospheric barista extraction tutorial with exact temperature and time callouts.',
    tone: 'Documentary',
    duration_sec: 18,
    source_media_url: null,
    pct: 100,
    stage: 'ready_to_publish',
    live: false,
    script: 'Nine bars of pressure. Ninety-three degrees Celsius. Twenty-eight seconds.',
    movie_definition: {
      ...SEED_MOVIE,
      scenes: [
        {
          id: 'sc_esp_1',
          duration: 9,
          elements: [
            {
              type: 'image',
              src: '/src/assets/images/reel_culinary_espresso_1797486165438.jpg',
              resize: 'cover',
              zoom: 3,
            },
            {
              type: 'text',
              text: '9 BARS · 93°C · 28 SEC',
              position: { x: 540, y: 860 },
              fontSize: 68,
              color: '#F5F7FA',
              start: 0.3,
              duration: 7.5,
            },
          ],
        },
      ],
    },
    render_url: '/renders/reel_03_espresso.mp4',
    thumbnail_url: '/src/assets/images/reel_culinary_espresso_1797486165438.jpg',
    is_public: true,
    category: 'Culinary',
    views: 87400,
    completion_rate: 76.5,
    created_at: '2026-12-15T08:10:00Z',
    updated_at: '2026-12-15T08:12:00Z',
  },
  {
    id: 'reel_04',
    user_id: DEFAULT_DEMO_USER_ID,
    title: 'Kraftwerk Berlin Volumetric Rig',
    input_type: 'text',
    prompt: 'Fast kinetic tour date teaser over volumetric lighting stage backdrop.',
    tone: 'High-Contrast Minimal',
    duration_sec: 12,
    source_media_url: null,
    pct: 100,
    stage: 'ready_to_publish',
    live: false,
    script: 'Twelve nights across Europe. Custom volumetric stage rig programmed frame-accurate.',
    movie_definition: {
      ...SEED_MOVIE,
      scenes: [
        {
          id: 'sc_stage_1',
          duration: 6,
          elements: [
            {
              type: 'image',
              src: '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
              resize: 'cover',
              zoom: 2,
            },
            {
              type: 'text',
              text: 'KRAFTWERK BERLIN',
              position: { x: 540, y: 840 },
              fontSize: 74,
              color: '#F5F7FA',
              start: 0.2,
              duration: 5.5,
            },
          ],
        },
      ],
    },
    render_url: '/renders/reel_04_kraftwerk.mp4',
    thumbnail_url: '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
    is_public: true,
    category: 'Live Events',
    views: 112600,
    completion_rate: 80.3,
    created_at: '2026-12-14T22:45:00Z',
    updated_at: '2026-12-14T22:47:00Z',
  },
  {
    id: 'reel_05',
    user_id: DEFAULT_DEMO_USER_ID,
    title: 'Glasshouse No. 4 Rain Study',
    input_type: 'image',
    prompt: 'Botanical photo essay reel with gentle vertical drift.',
    tone: 'Atmospheric Essay',
    duration_sec: 15,
    source_media_url: '/src/assets/images/reel_botanical_glasshouse_1797486164999.jpg',
    pct: 100,
    stage: 'ready_to_publish',
    live: false,
    script: 'Victorian cast-iron ribs trap November rain while subtropical ferns breathe.',
    movie_definition: {
      ...SEED_MOVIE,
      scenes: [
        {
          id: 'sc_bot_1',
          duration: 7.5,
          elements: [
            {
              type: 'image',
              src: '/src/assets/images/reel_botanical_glasshouse_1797486164999.jpg',
              resize: 'cover',
              zoom: 2,
            },
            {
              type: 'text',
              text: 'GLASSHOUSE NO. 4',
              position: { x: 540, y: 870 },
              fontSize: 70,
              color: '#F5F7FA',
              start: 0.3,
              duration: 6.5,
            },
          ],
        },
      ],
    },
    render_url: '/renders/reel_05_glasshouse.mp4',
    thumbnail_url: '/src/assets/images/reel_botanical_glasshouse_1797486164999.jpg',
    is_public: true,
    category: 'Editorial',
    views: 58300,
    completion_rate: 79.8,
    created_at: '2026-12-13T17:30:00Z',
    updated_at: '2026-12-13T17:32:00Z',
  },
  {
    id: 'reel_06',
    user_id: DEFAULT_DEMO_USER_ID,
    title: 'Legacy Audio Codec Migration Reel',
    input_type: 'video',
    prompt: 'Explain spatial audio stems from uploaded clip.',
    tone: 'Technical Brief',
    duration_sec: 20,
    source_media_url: null,
    pct: 61,
    stage: 'failed',
    live: false,
    script: 'Migrating multi-track field recordings into lossless spatial stems.',
    movie_definition: SEED_MOVIE,
    render_url: null,
    thumbnail_url: '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
    is_public: false,
    category: 'Product Launch',
    views: 0,
    completion_rate: 0,
    created_at: '2026-12-14T11:40:00Z',
    updated_at: '2026-12-14T11:42:00Z',
  },
];

const memRenderJobs: RenderJobRow[] = [
  {
    id: 'job_01',
    reel_id: 'reel_01',
    user_id: DEFAULT_DEMO_USER_ID,
    json2video_movie_id: 'j2v_m84x91a0k',
    status: 'done',
    attempts: 1,
    error_message: null,
    credit_cost: 15,
    created_at: '2026-12-16T14:20:00Z',
    updated_at: '2026-12-16T14:22:00Z',
  },
  {
    id: 'job_06',
    reel_id: 'reel_06',
    user_id: DEFAULT_DEMO_USER_ID,
    json2video_movie_id: 'j2v_m04e55q2p',
    status: 'failed',
    attempts: 3,
    error_message: 'JSON2Video error: Audio stream sample rate mismatch (96kHz PCM); expected 48kHz.',
    credit_cost: 0,
    created_at: '2026-12-14T11:40:00Z',
    updated_at: '2026-12-14T11:42:00Z',
  },
];

const memActivity: ActivityRow[] = [
  {
    id: 'act_01',
    reel_id: 'reel_01',
    user_id: DEFAULT_DEMO_USER_ID,
    reel_title: 'Calibre 09 Titanium Launch Teaser',
    stage: 'ready_to_publish',
    status: 'completed',
    message: 'JSON2Video MP4 master rendered and ready to publish (15 credits).',
    duration_ms: 11380,
    created_at: '2026-12-16T14:22:00Z',
  },
  {
    id: 'act_02',
    reel_id: 'reel_06',
    user_id: DEFAULT_DEMO_USER_ID,
    reel_title: 'Legacy Audio Codec Migration Reel',
    stage: 'failed',
    status: 'failed',
    message: 'JSON2Video error after 3 attempts: Audio stream sample rate mismatch (96kHz PCM).',
    duration_ms: 4210,
    created_at: '2026-12-14T11:42:00Z',
  },
];

const memCreditUsage: CreditUsageRow[] = [
  {
    id: 'cu_01',
    user_id: DEFAULT_DEMO_USER_ID,
    reel_id: 'reel_01',
    render_job_id: 'job_01',
    credits_used: 15,
    action: 'JSON2Video 1080×1920 Render (15s)',
    remaining_account_balance: 542,
    created_at: '2026-12-16T14:22:00Z',
  },
  {
    id: 'cu_02',
    user_id: DEFAULT_DEMO_USER_ID,
    reel_id: 'reel_02',
    render_job_id: null,
    credits_used: 14,
    action: 'JSON2Video 1080×1920 Render (14s)',
    remaining_account_balance: 557,
    created_at: '2026-12-15T19:07:00Z',
  },
  {
    id: 'cu_03',
    user_id: DEFAULT_DEMO_USER_ID,
    reel_id: 'reel_03',
    render_job_id: null,
    credits_used: 18,
    action: 'JSON2Video 1080×1920 Render (18s)',
    remaining_account_balance: 571,
    created_at: '2026-12-15T08:12:00Z',
  },
];

const memSchedules: ScheduleRow[] = [
  {
    id: 'sch_01',
    user_id: DEFAULT_DEMO_USER_ID,
    reel_id: 'reel_01',
    reel_title: 'Calibre 09 Titanium Launch Teaser',
    platform: 'Instagram Reels',
    scheduled_at: '2026-12-18T17:00:00Z',
    status: 'scheduled',
    caption: 'Grade-5 titanium meets 60Hz sweep. Built to spec.',
    hashtags: ['#horology', '#industrialdesign', '#chronograph'],
    created_at: '2026-12-16T15:00:00Z',
  },
  {
    id: 'sch_02',
    user_id: DEFAULT_DEMO_USER_ID,
    reel_id: 'reel_02',
    reel_title: 'Mallorca Travertine Residence Tour',
    platform: 'YouTube Shorts',
    scheduled_at: '2026-12-19T15:30:00Z',
    status: 'scheduled',
    caption: 'Golden hour shadows across board-formed concrete and travertine.',
    hashtags: ['#architecture', '#minimalism', '#mallorca'],
    created_at: '2026-12-15T20:00:00Z',
  },
];

const memTemplates: TemplateRow[] = [
  {
    id: 'tpl_01',
    user_id: DEFAULT_DEMO_USER_ID,
    name: 'Architectural Spec Sheet',
    description: 'Slow architectural push-in paired with crisp lower-third coordinate callouts.',
    input_type: 'video',
    duration_sec: 15,
    tone: 'Calm Editorial',
    preset_prompt: 'Showcase spatial geometry with clean sans headers and subtle coordinate captions.',
    scene_count: 3,
    default_palette: ['#07090F', '#F5F7FA', '#9AA3B8'],
    usage_count: 412,
    created_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 'tpl_02',
    name: 'Macro Hardware Drop',
    user_id: DEFAULT_DEMO_USER_ID,
    description: 'High-contrast product reveal synchronized to percussive 118 BPM cut markers.',
    input_type: 'image',
    duration_sec: 15,
    tone: 'Editorial Precision',
    preset_prompt: 'Sequence 3 macro stills with bold kinetic spec overlays and indigo accent rules.',
    scene_count: 4,
    default_palette: ['#050505', '#D4FF38', '#FAFAFA'],
    usage_count: 689,
    created_at: '2026-12-02T10:00:00Z',
  },
];

function getServerUserScopedClient(token?: string) {
  if (token) {
    return getSupabaseAnonClient(token);
  }
  // Signed HttpOnly cookie session (`rf_session`) verified by `resolveUserSession(req)`.
  // Every query using this client explicitly filters `.eq('user_id', userId)`.
  return getSupabaseServiceClient() || getSupabaseAnonClient();
}

let seededOk = false;
let seedPromise: Promise<void> | null = null;
async function ensureDemoSeeded(): Promise<void> {
  if (seededOk || !isSupabaseConfigured()) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      const sb = getSupabaseServiceClient();
      if (!sb) {
        seedPromise = null;
        return;
      }
      const { count, error } = await sb
        .from('reels')
        .select('id', { count: 'exact', head: true });
      if (error) {
        console.warn('[store:seed]', error.message);
        seedPromise = null;
        return;
      }
      if ((count ?? 0) > 0) {
        seededOk = true;
        return;
      }

      const { error: reelsErr } = await sb
        .from('reels')
        .upsert(memReels, { onConflict: 'id', ignoreDuplicates: true });
      if (reelsErr) {
        console.warn('[store:seed:reels]', reelsErr.message);
        seedPromise = null;
        return;
      }
      await sb.from('render_jobs').upsert(memRenderJobs, { onConflict: 'id', ignoreDuplicates: true });
      await sb.from('activity').upsert(memActivity, { onConflict: 'id', ignoreDuplicates: true });
      await sb.from('credit_usage').upsert(memCreditUsage, { onConflict: 'id', ignoreDuplicates: true });
      await sb.from('schedules').upsert(memSchedules, { onConflict: 'id', ignoreDuplicates: true });
      await sb.from('templates').upsert(memTemplates, { onConflict: 'id', ignoreDuplicates: true });
      seededOk = true;
    })().catch((err) => {
      console.warn('[store:seed]', err instanceof Error ? err.message : String(err));
      seedPromise = null;
    });
  }
  await seedPromise;
}

// Repository methods (Supabase Postgres when configured, fallback store otherwise)
export async function listUserReels(
  userId: string,
  opts: { search?: string; inputType?: string; stage?: string; page?: number; limit?: number },
  token?: string
): Promise<{ items: ReelsRow[]; total: number }> {
  const limit = Math.min(50, Math.max(1, opts.limit || 24));
  const page = Math.max(1, opts.page || 1);
  const from = (page - 1) * limit;

  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    let q = sb
      .from('reels')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(from, from + limit - 1);

    if (opts.inputType && opts.inputType !== 'all') q = q.eq('input_type', opts.inputType);
    if (opts.stage && opts.stage !== 'all') q = q.eq('stage', opts.stage);
    if (opts.search?.trim()) q = q.ilike('title', `%${opts.search.trim()}%`);

    const { data, count, error } = await q;
    if (!error && data) {
      return { items: data as ReelsRow[], total: count ?? data.length };
    }
    if (error) console.warn('[store:listUserReels]', error.message);
  }

  let items = memReels.filter((r) => r.user_id === userId);
  if (opts.inputType && opts.inputType !== 'all') {
    items = items.filter((r) => r.input_type === opts.inputType);
  }
  if (opts.stage && opts.stage !== 'all') {
    items = items.filter((r) => r.stage === opts.stage);
  }
  if (opts.search?.trim()) {
    const s = opts.search.trim().toLowerCase();
    items = items.filter(
      (r) =>
        r.title.toLowerCase().includes(s) ||
        r.category.toLowerCase().includes(s) ||
        r.prompt.toLowerCase().includes(s)
    );
  }
  return { items: items.slice(from, from + limit), total: items.length };
}

export async function listPublicGallery(opts: {
  inputType?: string;
  category?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: ReelsRow[]; total: number }> {
  const limit = Math.min(50, Math.max(1, opts.limit || 24));
  const page = Math.max(1, opts.page || 1);
  const from = (page - 1) * limit;

  await ensureDemoSeeded();
  const sb = getSupabaseAnonClient();
  if (sb && isSupabaseConfigured()) {
    let q = sb
      .from('reels')
      .select('*', { count: 'exact' })
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .range(from, from + limit - 1);
    if (opts.inputType && opts.inputType !== 'all') q = q.eq('input_type', opts.inputType);
    if (opts.category && opts.category !== 'All') q = q.eq('category', opts.category);
    const { data, count, error } = await q;
    if (!error && data) {
      return { items: data as ReelsRow[], total: count ?? data.length };
    }
    if (error) console.warn('[store:listPublicGallery]', error.message);
  }

  let items = memReels.filter((r) => r.is_public);
  if (opts.inputType && opts.inputType !== 'all') {
    items = items.filter((r) => r.input_type === opts.inputType);
  }
  if (opts.category && opts.category !== 'All') {
    items = items.filter((r) => r.category === opts.category);
  }
  return { items: items.slice(from, from + limit), total: items.length };
}

export async function getPublicReelById(id: string): Promise<ReelsRow | null> {
  await ensureDemoSeeded();
  const sb = getSupabaseAnonClient();
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('reels')
      .select('*')
      .eq('id', id)
      .eq('is_public', true)
      .maybeSingle();
    if (!error && data) return data as ReelsRow;
  }
  return memReels.find((r) => r.id === id && r.is_public) || null;
}

export async function getReelBasic(id: string): Promise<ReelsRow | null> {
  const sb = getSupabaseServiceClient();
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb.from('reels').select('*').eq('id', id).maybeSingle();
    if (!error && data) return data as ReelsRow;
  }
  return memReels.find((r) => r.id === id) || null;
}

export async function getUserReelWithActivity(
  id: string,
  userId: string,
  token?: string
): Promise<{ reel: ReelsRow; activity: ActivityRow[]; render_jobs: RenderJobRow[] } | null> {
  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data: reel, error } = await sb
      .from('reels')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      console.warn('[store:getUserReelWithActivity]', error.message);
    } else if (reel) {
      const { data: act } = await sb
        .from('activity')
        .select('*')
        .eq('reel_id', id)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      const { data: jobs } = await sb
        .from('render_jobs')
        .select('*')
        .eq('reel_id', id)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      return {
        reel: reel as ReelsRow,
        activity: (act as ActivityRow[]) || [],
        render_jobs: (jobs as RenderJobRow[]) || [],
      };
    } else {
      return null;
    }
  }

  const reel = memReels.find((r) => r.id === id && r.user_id === userId);
  if (!reel) return null;
  return {
    reel,
    activity: memActivity
      .filter((a) => a.reel_id === id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    render_jobs: memRenderJobs.filter((j) => j.reel_id === id),
  };
}

export async function createReelRecord(row: ReelsRow, token?: string): Promise<ReelsRow> {
  const sb = getSupabaseServiceClient() || getSupabaseAnonClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb.from('reels').insert(row).select('*').single();
    if (!error && data) return data as ReelsRow;
    if (error) console.warn('[store:createReelRecord]', error.message);
  }
  memReels.unshift(row);
  return row;
}

export async function updateReelRecord(
  id: string,
  patch: Partial<ReelsRow>,
  useServiceRole = false,
  token?: string,
  userId?: string
): Promise<ReelsRow | null> {
  const sb = useServiceRole ? getSupabaseServiceClient() : getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    let q = sb
      .from('reels')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!useServiceRole && userId) {
      q = q.eq('user_id', userId);
    }
    const { data, error } = await q.select('*').maybeSingle();
    if (!error) return (data as ReelsRow | null) ?? null;
    console.warn('[store:updateReelRecord]', error.message);
  }
  const idx = memReels.findIndex((r) => r.id === id && (!userId || r.user_id === userId));
  if (idx === -1) return null;
  memReels[idx] = { ...memReels[idx], ...patch, updated_at: new Date().toISOString() };
  return memReels[idx];
}

export async function deleteUserReel(id: string, userId: string, token?: string): Promise<boolean> {
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('reels')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select('id');
    if (!error) return Boolean(data && data.length > 0);
    console.warn('[store:deleteUserReel]', error.message);
  }
  const idx = memReels.findIndex((r) => r.id === id && r.user_id === userId);
  if (idx === -1) return false;
  memReels.splice(idx, 1);
  return true;
}

export async function insertActivityRecord(row: ActivityRow): Promise<void> {
  const sb = getSupabaseServiceClient();
  if (sb && isSupabaseConfigured()) {
    const { error } = await sb.from('activity').insert(row);
    if (error) console.warn('[store:insertActivityRecord]', error.message);
    return;
  }
  memActivity.unshift(row);
}

export async function listUserActivity(userId: string, token?: string): Promise<ActivityRow[]> {
  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('activity')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (!error && data) return data as ActivityRow[];
    if (error) console.warn('[store:listUserActivity]', error.message);
  }
  return memActivity.filter((a) => a.user_id === userId).slice(0, 20);
}

export async function upsertRenderJob(job: RenderJobRow): Promise<RenderJobRow> {
  const sb = getSupabaseServiceClient();
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('render_jobs')
      .upsert(job, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) console.warn('[store:upsertRenderJob]', error.message);
    if (!error && data) return data as RenderJobRow;
  }
  const idx = memRenderJobs.findIndex((j) => j.id === job.id);
  if (idx === -1) memRenderJobs.unshift(job);
  else memRenderJobs[idx] = job;
  return job;
}

export async function findRenderJobByMovieId(movieId: string): Promise<RenderJobRow | null> {
  // Strictly server-side service role lookup (used by webhook verification)
  const sb = getSupabaseServiceClient();
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('render_jobs')
      .select('*')
      .eq('json2video_movie_id', movieId)
      .maybeSingle();
    if (!error && data) return data as RenderJobRow;
  }
  return memRenderJobs.find((j) => j.json2video_movie_id === movieId) || null;
}

export async function insertCreditUsage(entry: CreditUsageRow): Promise<void> {
  const sb = getSupabaseServiceClient();
  if (sb && isSupabaseConfigured()) {
    const { error } = await sb.from('credit_usage').insert(entry);
    if (error) console.warn('[store:insertCreditUsage]', error.message);
    return;
  }
  memCreditUsage.unshift(entry);
}

export async function getUserMonthlyReelCount(userId: string, token?: string): Promise<number> {
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { count, error } = await sb
      .from('reels')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', monthStart.toISOString());
    if (!error && typeof count === 'number') return count;
  }

  return memReels.filter(
    (r) => r.user_id === userId && new Date(r.created_at) >= monthStart
  ).length;
}

export async function getBillingSummary(userId: string, token?: string) {
  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  let rows = memCreditUsage.filter((c) => c.user_id === userId);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('credit_usage')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error && data) rows = data as CreditUsageRow[];
    if (error) console.warn('[store:getBillingSummary]', error.message);
  }

  const totalSpent = rows.reduce((acc, r) => acc + r.credits_used, 0);
  const latestBalance =
    rows[0]?.remaining_account_balance ?? Math.max(0, JSON2VIDEO_FREE_CREDIT_CAP - totalSpent);

  const ledgerSlice = rows.slice(0, 10);
  const titleMap = new Map<string, string>();
  for (const r of memReels) {
    titleMap.set(r.id, r.title);
  }
  if (sb && isSupabaseConfigured() && ledgerSlice.length > 0) {
    const ids = Array.from(new Set(ledgerSlice.map((l) => l.reel_id)));
    const { data: reelRows } = await sb.from('reels').select('id,title').in('id', ids);
    if (reelRows) {
      for (const row of reelRows as Array<{ id: string; title: string }>) {
        titleMap.set(row.id, row.title);
      }
    }
  }

  return {
    credits_spent: totalSpent,
    credits_remaining: latestBalance,
    account_cap: JSON2VIDEO_FREE_CREDIT_CAP,
    recent_ledger: ledgerSlice.map((entry) => ({
      ...entry,
      reel_title: titleMap.get(entry.reel_id) || entry.reel_id,
    })),
  };
}

// Schedule CRUD
export async function listSchedules(userId: string, token?: string): Promise<ScheduleRow[]> {
  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('schedules')
      .select('*')
      .eq('user_id', userId)
      .order('scheduled_at', { ascending: true });
    if (!error && data) return data as ScheduleRow[];
    if (error) console.warn('[store:listSchedules]', error.message);
  }
  return memSchedules.filter((s) => s.user_id === userId);
}

export async function createSchedule(row: ScheduleRow, token?: string): Promise<ScheduleRow> {
  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb.from('schedules').insert(row).select('*').single();
    if (!error && data) return data as ScheduleRow;
    if (error) console.warn('[store:createSchedule]', error.message);
  }
  memSchedules.unshift(row);
  return row;
}

export async function updateSchedule(
  id: string,
  userId: string,
  patch: Partial<ScheduleRow>,
  token?: string
): Promise<ScheduleRow | null> {
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('schedules')
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();
    if (!error) return (data as ScheduleRow | null) ?? null;
    console.warn('[store:updateSchedule]', error.message);
  }
  const idx = memSchedules.findIndex((s) => s.id === id && s.user_id === userId);
  if (idx === -1) return null;
  memSchedules[idx] = { ...memSchedules[idx], ...patch };
  return memSchedules[idx];
}

export async function deleteSchedule(id: string, userId: string, token?: string): Promise<boolean> {
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('schedules')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select('id');
    if (!error) return Boolean(data && data.length > 0);
    console.warn('[store:deleteSchedule]', error.message);
  }
  const idx = memSchedules.findIndex((s) => s.id === id && s.user_id === userId);
  if (idx === -1) return false;
  memSchedules.splice(idx, 1);
  return true;
}

// Templates CRUD
export async function listTemplates(userId: string, token?: string): Promise<TemplateRow[]> {
  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('templates')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error && data) return data as TemplateRow[];
    if (error) console.warn('[store:listTemplates]', error.message);
  }
  return memTemplates.filter((t) => t.user_id === userId);
}

export async function createTemplate(row: TemplateRow, token?: string): Promise<TemplateRow> {
  await ensureDemoSeeded();
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb.from('templates').insert(row).select('*').single();
    if (!error && data) return data as TemplateRow;
    if (error) console.warn('[store:createTemplate]', error.message);
  }
  memTemplates.unshift(row);
  return row;
}

export async function updateTemplate(
  id: string,
  userId: string,
  patch: Partial<TemplateRow>,
  token?: string
): Promise<TemplateRow | null> {
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('templates')
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();
    if (!error) return (data as TemplateRow | null) ?? null;
    console.warn('[store:updateTemplate]', error.message);
  }
  const idx = memTemplates.findIndex((t) => t.id === id && t.user_id === userId);
  if (idx === -1) return null;
  memTemplates[idx] = { ...memTemplates[idx], ...patch };
  return memTemplates[idx];
}

export async function deleteTemplate(id: string, userId: string, token?: string): Promise<boolean> {
  const sb = getServerUserScopedClient(token);
  if (sb && isSupabaseConfigured()) {
    const { data, error } = await sb
      .from('templates')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select('id');
    if (!error) return Boolean(data && data.length > 0);
    console.warn('[store:deleteTemplate]', error.message);
  }
  const idx = memTemplates.findIndex((t) => t.id === id && t.user_id === userId);
  if (idx === -1) return false;
  memTemplates.splice(idx, 1);
  return true;
}
