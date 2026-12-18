export type InputType = 'text' | 'image' | 'video';
export type PipelineStage = 'script' | 'composition' | 'render' | 'ready' | 'ready_to_publish' | 'failed';
export type SocialPlatform = 'Instagram Reels' | 'TikTok' | 'YouTube Shorts';

export interface MovieElement {
  type: 'video' | 'image' | 'text' | 'audio' | 'voice' | 'shape';
  src?: string;
  text?: string;
  voice?: string;
  resize?: 'cover' | 'contain' | 'fit';
  zoom?: number;
  style?: string;
  position?: { x: number; y: number };
  fontSize?: number;
  color?: string;
  start?: number;
  duration?: number;
  transition?: {
    type: 'fade' | 'wipe' | 'slide-up' | 'zoom' | 'dissolve';
    duration: number;
  };
  animation?: string;
}

export interface MovieScene {
  id: string;
  comment?: string;
  background_color?: string;
  'background-color'?: string;
  duration: number;
  transition?: {
    style: string;
    duration: number;
  };
  elements: MovieElement[];
}

export interface MovieDefinition {
  resolution: string;
  width?: number;
  height?: number;
  aspect_ratio?: string;
  model?: string;
  fps: 60 | 30 | 24;
  quality: 'high' | 'draft';
  audio_track?: {
    src: string;
    volume: number;
    fade_out: number;
  };
  scenes: MovieScene[];
}

export interface Reel {
  id: string;
  title: string;
  input_type: InputType;
  pct: number;
  stage: PipelineStage;
  script: string;
  movie_definition: MovieDefinition;
  json2video_movie_id: string;
  render_url: string | null;
  thumbnail_url: string;
  duration_sec: number;
  aspect_ratio: string;
  is_public: boolean;
  category: string;
  views: number;
  completion_rate: number;
  created_at: string;
  prompt: string;
  tone: string;
  accent_hex: string;
}

export interface ActivityItem {
  id: string;
  reel_id: string;
  reel_title: string;
  stage: PipelineStage;
  status: 'completed' | 'in_progress' | 'warning' | 'failed';
  message: string;
  timestamp: string;
  duration_ms: number;
}

export interface ScheduleItem {
  id: string;
  reel_id: string;
  reel_title: string;
  platform: SocialPlatform;
  scheduled_at: string;
  status: 'scheduled' | 'published' | 'draft';
  caption: string;
  hashtags: string[];
}

export interface Template {
  id: string;
  name: string;
  description: string;
  input_type: InputType;
  duration_sec: number;
  tone: string;
  preset_prompt: string;
  scene_count: number;
  default_palette: string[];
  usage_count: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  creator_name: string;
  creator_handle: string;
  category: string;
  input_type: InputType;
  duration_sec: number;
  aspect_ratio?: string;
  views: number;
  remixes: number;
  thumbnail_url: string;
  render_url: string | null;
  movie_definition: MovieDefinition;
  script: string;
  accent_hex: string;
  created_at: string;
}

export interface PricingPlan {
  id: string;
  name: string;
  target_audience: string;
  monthly_price: number;
  annual_price: number;
  credits_per_month: number;
  max_duration_sec: number;
  resolution: string;
  features: string[];
  cta_label: string;
  highlighted?: boolean;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  organization: string;
  quote: string;
  metric_label: string;
  avatar_url?: string;
}

export interface CreditUsage {
  credits_spent: number;
  credits_remaining: number;
  monthly_allowance: number;
  reset_date: string;
  plan_name: string;
  recent_ledger: Array<{
    id: string;
    action: string;
    credits: number;
    timestamp: string;
    reel_title: string;
  }>;
}

export interface InvoiceItem {
  id: string;
  date: string;
  description: string;
  amount_usd: number;
  status: 'paid' | 'pending';
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  published_at: string;
  read_time: string;
  author_name: string;
  author_role: string;
  body: string[];
}

export const GENERATED_IMAGES = {
  architecture: '/src/assets/images/reel_architecture_concrete_1797486165816.jpg',
  watches: '/src/assets/images/reel_watches_macro_1797486166375.jpg',
  espresso: '/src/assets/images/reel_culinary_espresso_1797486165438.jpg',
  stage: '/src/assets/images/reel_stage_volumetric_1797486166310.jpg',
  glasshouse: '/src/assets/images/reel_botanical_glasshouse_1797486164999.jpg',
  portrait: '/src/assets/images/creator_portrait_studio_1797486164218.jpg',
};

export const HERO_MOVIE_DEFINITION: MovieDefinition = {
  resolution: '1080x1920',
  fps: 60,
  quality: 'high',
  audio_track: {
    src: 'synth_pulse_118bpm.wav',
    volume: 0.72,
    fade_out: 1.2,
  },
  scenes: [
    {
      id: 'scene_01_hook',
      comment: 'Cold open architectural frame with deterministic kinetic title',
      background_color: '#050505',
      duration: 4.5,
      transition: { style: 'crossfade', duration: 0.4 },
      elements: [
        {
          type: 'image',
          src: GENERATED_IMAGES.architecture,
          start: 0,
          duration: 4.5,
          animation: 'ken-burns-in',
        },
        {
          type: 'text',
          text: 'BRUTALIST LIGHT',
          style: 'display-bold',
          position: { x: 540, y: 860 },
          fontSize: 84,
          color: '#FAFAFA',
          start: 0.3,
          duration: 3.9,
          transition: { type: 'slide-up', duration: 0.35 },
        },
        {
          type: 'text',
          text: 'Travertine pavilion · Mallorca',
          style: 'caption-mono',
          position: { x: 540, y: 970 },
          fontSize: 32,
          color: '#A1A1AA',
          start: 0.7,
          duration: 3.5,
          transition: { type: 'fade', duration: 0.3 },
        },
      ],
    },
    {
      id: 'scene_02_precision',
      comment: 'Macro mechanical detail beat',
      background_color: '#0B0B0D',
      duration: 5.0,
      transition: { style: 'wipe-left', duration: 0.35 },
      elements: [
        {
          type: 'image',
          src: GENERATED_IMAGES.watches,
          start: 0,
          duration: 5.0,
          animation: 'pan-subtle',
        },
        {
          type: 'text',
          text: 'ZERO FRAME DRIFT',
          style: 'display-bold',
          position: { x: 540, y: 840 },
          fontSize: 78,
          color: '#FAFAFA',
          start: 0.25,
          duration: 4.5,
          transition: { type: 'slide-up', duration: 0.3 },
        },
        {
          type: 'text',
          text: '60 fps · Exact JSON coordinates',
          style: 'caption-mono',
          position: { x: 540, y: 950 },
          fontSize: 32,
          color: '#818CF8',
          start: 0.5,
          duration: 4.2,
        },
      ],
    },
    {
      id: 'scene_03_outro',
      comment: 'Atmospheric stage outro with CTA lockup',
      background_color: '#050505',
      duration: 4.5,
      elements: [
        {
          type: 'image',
          src: GENERATED_IMAGES.stage,
          start: 0,
          duration: 4.5,
          animation: 'zoom-out',
        },
        {
          type: 'text',
          text: 'RENDERED TO SPEC',
          style: 'display-bold',
          position: { x: 540, y: 880 },
          fontSize: 76,
          color: '#FAFAFA',
          start: 0.2,
          duration: 4.0,
          transition: { type: 'fade', duration: 0.35 },
        },
        {
          type: 'text',
          text: 'Compiled in 11.4s · No hallucinations',
          style: 'caption-mono',
          position: { x: 540, y: 985 },
          fontSize: 30,
          color: '#22C55E',
          start: 0.6,
          duration: 3.6,
        },
      ],
    },
  ],
};

export const REELS_FIXTURES: Reel[] = [
  {
    id: 'reel_01',
    title: 'Calibre 09 Titanium Launch Teaser',
    input_type: 'image',
    pct: 100,
    stage: 'ready',
    script:
      'Brushed grade-5 titanium meets a 60Hz mechanical sweep. Built to exact tolerances — rendered frame by frame with zero drift.',
    movie_definition: {
      resolution: '1080x1920',
      fps: 60,
      quality: 'high',
      scenes: [
        {
          id: 'sc_watch_1',
          background_color: '#050505',
          duration: 5,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.watches, start: 0, duration: 5, animation: 'ken-burns-in' },
            { type: 'text', text: 'CALIBRE 09 TITANIUM', position: { x: 540, y: 860 }, fontSize: 72, color: '#FAFAFA', start: 0.3, duration: 4.4 },
            { type: 'text', text: 'Grade-5 brushed bezel · 72h reserve', position: { x: 540, y: 960 }, fontSize: 30, color: '#A1A1AA', start: 0.7, duration: 4.0 },
          ],
        },
        {
          id: 'sc_watch_2',
          background_color: '#0B0B0D',
          duration: 5,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.stage, start: 0, duration: 5, animation: 'zoom-out' },
            { type: 'text', text: 'SWISS CHRONOGRAPHY', position: { x: 540, y: 880 }, fontSize: 70, color: '#FAFAFA', start: 0.2, duration: 4.5 },
            { type: 'text', text: 'Available October 24', position: { x: 540, y: 975 }, fontSize: 32, color: '#818CF8', start: 0.6, duration: 4.0 },
          ],
        },
      ],
    },
    json2video_movie_id: 'j2v_m84x91a0k',
    render_url: '/renders/reel_01_calibre09.mp4',
    thumbnail_url: GENERATED_IMAGES.watches,
    duration_sec: 15,
    aspect_ratio: '9:16',
    is_public: true,
    category: 'Product Launch',
    views: 148200,
    completion_rate: 78.4,
    created_at: '2026-12-16T14:20:00Z',
    prompt: 'Luxury macro chronograph reveal with sharp typographic specs and indigo rim accents.',
    tone: 'Editorial Precision',
    accent_hex: '#818CF8',
  },
  {
    id: 'reel_02',
    title: 'Mallorca Travertine Residence Tour',
    input_type: 'video',
    pct: 100,
    stage: 'ready',
    script:
      'Board-formed concrete meets golden-hour Mediterranean shadow. Three architectural volumes carved straight into limestone.',
    movie_definition: HERO_MOVIE_DEFINITION,
    json2video_movie_id: 'j2v_m72k19p2q',
    render_url: '/renders/reel_02_mallorca.mp4',
    thumbnail_url: GENERATED_IMAGES.architecture,
    duration_sec: 14,
    aspect_ratio: '9:16',
    is_public: true,
    category: 'Architecture',
    views: 94500,
    completion_rate: 82.1,
    created_at: '2026-12-15T19:05:00Z',
    prompt: 'Architectural walkthrough reel paced to golden hour cuts with minimal lower-third captions.',
    tone: 'Calm Editorial',
    accent_hex: '#F59E0B',
  },
  {
    id: 'reel_03',
    title: 'Single-Origin Extraction Breakdown',
    input_type: 'text',
    pct: 74,
    stage: 'render',
    script:
      '9 bars of pressure. 93 degrees Celsius. Twenty-eight seconds to pull tiger-striped crema from washed Ethiopian heirloom beans.',
    movie_definition: {
      resolution: '1080x1920',
      fps: 60,
      quality: 'high',
      scenes: [
        {
          id: 'sc_esp_1',
          background_color: '#0B0B0D',
          duration: 6,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.espresso, start: 0, duration: 6, animation: 'ken-burns-in' },
            { type: 'text', text: '9 BARS · 93°C · 28 SEC', position: { x: 540, y: 860 }, fontSize: 68, color: '#FAFAFA', start: 0.3, duration: 5.2 },
            { type: 'text', text: 'Washed Yirgacheffe dial-in', position: { x: 540, y: 955 }, fontSize: 30, color: '#F59E0B', start: 0.8, duration: 4.8 },
          ],
        },
      ],
    },
    json2video_movie_id: 'j2v_m99r42z8w',
    render_url: null,
    thumbnail_url: GENERATED_IMAGES.espresso,
    duration_sec: 18,
    aspect_ratio: '9:16',
    is_public: false,
    category: 'Culinary',
    views: 0,
    completion_rate: 0,
    created_at: '2026-12-16T21:10:00Z',
    prompt: 'Describe an atmospheric barista extraction tutorial with exact temperature and time callouts.',
    tone: 'Documentary',
    accent_hex: '#F59E0B',
  },
  {
    id: 'reel_04',
    title: 'Berlin Autumn Tour Announcement',
    input_type: 'text',
    pct: 48,
    stage: 'composition',
    script:
      'Twelve nights across Europe. Custom volumetric stage rig programmed frame-accurate to modular synth clock.',
    movie_definition: {
      resolution: '1080x1920',
      fps: 60,
      quality: 'high',
      scenes: [
        {
          id: 'sc_tour_1',
          background_color: '#050505',
          duration: 5,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.stage, start: 0, duration: 5, animation: 'ken-burns-in' },
            { type: 'text', text: 'KRAFTWERK BERLIN', position: { x: 540, y: 840 }, fontSize: 74, color: '#FAFAFA', start: 0.2, duration: 4.5 },
            { type: 'text', text: 'Nov 14 · Tickets live', position: { x: 540, y: 940 }, fontSize: 32, color: '#818CF8', start: 0.6, duration: 4.0 },
          ],
        },
      ],
    },
    json2video_movie_id: 'j2v_m31v87n1c',
    render_url: null,
    thumbnail_url: GENERATED_IMAGES.stage,
    duration_sec: 12,
    aspect_ratio: '9:16',
    is_public: false,
    category: 'Live Events',
    views: 0,
    completion_rate: 0,
    created_at: '2026-12-16T21:28:00Z',
    prompt: 'Fast kinetic tour date teaser over volumetric lighting stage backdrop.',
    tone: 'High-Contrast Minimal',
    accent_hex: '#818CF8',
  },
  {
    id: 'reel_05',
    title: 'Kew Gardens Rain Study',
    input_type: 'image',
    pct: 22,
    stage: 'script',
    script:
      'Victorian cast-iron ribs trap November rain while subtropical ferns breathe beneath diffused glass.',
    movie_definition: {
      resolution: '1080x1920',
      fps: 30,
      quality: 'high',
      scenes: [
        {
          id: 'sc_bot_1',
          background_color: '#050505',
          duration: 6,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.glasshouse, start: 0, duration: 6, animation: 'pan-subtle' },
            { type: 'text', text: 'GLASSHOUSE NO. 4', position: { x: 540, y: 870 }, fontSize: 72, color: '#FAFAFA', start: 0.3, duration: 5.0 },
            { type: 'text', text: 'Morning humidity log · 88%', position: { x: 540, y: 965 }, fontSize: 30, color: '#22C55E', start: 0.8, duration: 4.5 },
          ],
        },
      ],
    },
    json2video_movie_id: 'j2v_m11d04f7t',
    render_url: null,
    thumbnail_url: GENERATED_IMAGES.glasshouse,
    duration_sec: 15,
    aspect_ratio: '9:16',
    is_public: false,
    category: 'Editorial',
    views: 0,
    completion_rate: 0,
    created_at: '2026-12-16T21:35:00Z',
    prompt: 'Botanical photo essay reel with gentle vertical drift and serif-clean captions.',
    tone: 'Atmospheric Essay',
    accent_hex: '#22C55E',
  },
  {
    id: 'reel_06',
    title: 'Legacy Audio Codec Migration Reel',
    input_type: 'video',
    pct: 61,
    stage: 'failed',
    script:
      'Migrating multi-track field recordings into lossless spatial stems for mobile social feeds.',
    movie_definition: {
      resolution: '1080x1920',
      fps: 60,
      quality: 'high',
      scenes: [
        {
          id: 'sc_fail_1',
          background_color: '#050505',
          duration: 5,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.stage, start: 0, duration: 5 },
            { type: 'text', text: 'SPATIAL STEMS', position: { x: 540, y: 880 }, fontSize: 70, color: '#FAFAFA', start: 0.2, duration: 4.5 },
          ],
        },
      ],
    },
    json2video_movie_id: 'j2v_m04e55q2p',
    render_url: null,
    thumbnail_url: GENERATED_IMAGES.stage,
    duration_sec: 20,
    aspect_ratio: '9:16',
    is_public: false,
    category: 'Product Launch',
    views: 0,
    completion_rate: 0,
    created_at: '2026-12-14T11:40:00Z',
    prompt: 'Explain spatial audio stems from uploaded clip.',
    tone: 'Technical Brief',
    accent_hex: '#EF4444',
  },
  {
    id: 'reel_07',
    title: 'Studio Portrait Lighting Ratio 4:1',
    input_type: 'image',
    pct: 100,
    stage: 'ready',
    script:
      'One softbox feathered forty-five degrees off axis. Negative fill on the shadow side creates editorial depth in two seconds.',
    movie_definition: {
      resolution: '1080x1920',
      fps: 60,
      quality: 'high',
      scenes: [
        {
          id: 'sc_port_1',
          background_color: '#0B0B0D',
          duration: 6,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.portrait, start: 0, duration: 6, animation: 'ken-burns-in' },
            { type: 'text', text: '4:1 KEY RATIO', position: { x: 540, y: 860 }, fontSize: 76, color: '#FAFAFA', start: 0.3, duration: 5.2 },
            { type: 'text', text: 'Feathered 120cm Octabox', position: { x: 540, y: 955 }, fontSize: 30, color: '#A1A1AA', start: 0.7, duration: 4.8 },
          ],
        },
      ],
    },
    json2video_movie_id: 'j2v_m67y21k9m',
    render_url: '/renders/reel_07_portrait.mp4',
    thumbnail_url: GENERATED_IMAGES.portrait,
    duration_sec: 16,
    aspect_ratio: '9:16',
    is_public: true,
    category: 'Education',
    views: 63800,
    completion_rate: 75.2,
    created_at: '2026-12-13T16:15:00Z',
    prompt: 'Photo lighting breakdown with crisp callout numbers.',
    tone: 'Studio Breakdown',
    accent_hex: '#818CF8',
  },
  {
    id: 'reel_08',
    title: 'Autumn Botanical Conservatory',
    input_type: 'video',
    pct: 100,
    stage: 'ready',
    script:
      'Rain patterns against cast-iron mullions rendered at sixty frames per second with deterministic pacing.',
    movie_definition: {
      resolution: '1080x1920',
      fps: 60,
      quality: 'high',
      scenes: [
        {
          id: 'sc_cons_1',
          background_color: '#050505',
          duration: 6,
          elements: [
            { type: 'image', src: GENERATED_IMAGES.glasshouse, start: 0, duration: 6, animation: 'ken-burns-in' },
            { type: 'text', text: 'CONSERVATORY RAIN', position: { x: 540, y: 860 }, fontSize: 70, color: '#FAFAFA', start: 0.3, duration: 5.2 },
            { type: 'text', text: 'Kew Archive · 1848', position: { x: 540, y: 955 }, fontSize: 30, color: '#22C55E', start: 0.7, duration: 4.8 },
          ],
        },
      ],
    },
    json2video_movie_id: 'j2v_m52h83l4b',
    render_url: '/renders/reel_08_conservatory.mp4',
    thumbnail_url: GENERATED_IMAGES.glasshouse,
    duration_sec: 15,
    aspect_ratio: '9:16',
    is_public: true,
    category: 'Editorial',
    views: 41900,
    completion_rate: 79.8,
    created_at: '2026-12-12T09:50:00Z',
    prompt: 'Quiet archival conservatory showcase.',
    tone: 'Calm Editorial',
    accent_hex: '#22C55E',
  },
];

export const ACTIVITY_FIXTURES: ActivityItem[] = [
  {
    id: 'act_01',
    reel_id: 'reel_03',
    reel_title: 'Single-Origin Extraction Breakdown',
    stage: 'render',
    status: 'in_progress',
    message: 'Compositing 1,080 frames at 60 fps via JSON2Video worker node EU-West-2',
    timestamp: '2026-12-16T21:38:00Z',
    duration_ms: 8420,
  },
  {
    id: 'act_02',
    reel_id: 'reel_04',
    reel_title: 'Berlin Autumn Tour Announcement',
    stage: 'composition',
    status: 'in_progress',
    message: 'Validated scene timeline schema (3 scenes, 12.0s total duration)',
    timestamp: '2026-12-16T21:31:00Z',
    duration_ms: 1120,
  },
  {
    id: 'act_03',
    reel_id: 'reel_01',
    reel_title: 'Calibre 09 Titanium Launch Teaser',
    stage: 'ready',
    status: 'completed',
    message: 'MP4 master rendered and published to CDN edge cache (18.4 MB)',
    timestamp: '2026-12-16T14:22:00Z',
    duration_ms: 11380,
  },
  {
    id: 'act_04',
    reel_id: 'reel_06',
    reel_title: 'Legacy Audio Codec Migration Reel',
    stage: 'failed',
    status: 'failed',
    message: 'Audio stream sample rate mismatch (96kHz PCM); convert stem to 48kHz WAV',
    timestamp: '2026-12-14T11:42:00Z',
    duration_ms: 4210,
  },
  {
    id: 'act_05',
    reel_id: 'reel_02',
    reel_title: 'Mallorca Travertine Residence Tour',
    stage: 'ready',
    status: 'completed',
    message: 'Deterministic composition verified against schema v3; render complete',
    timestamp: '2026-12-15T19:07:00Z',
    duration_ms: 10940,
  },
];

export const SCHEDULE_FIXTURES: ScheduleItem[] = [
  {
    id: 'sch_01',
    reel_id: 'reel_01',
    reel_title: 'Calibre 09 Titanium Launch Teaser',
    platform: 'Instagram Reels',
    scheduled_at: '2026-12-18T17:00:00Z',
    status: 'scheduled',
    caption: 'Grade-5 titanium meets 60Hz sweep. Built to spec.',
    hashtags: ['#horology', '#industrialdesign', '#chronograph'],
  },
  {
    id: 'sch_02',
    reel_id: 'reel_02',
    reel_title: 'Mallorca Travertine Residence Tour',
    platform: 'YouTube Shorts',
    scheduled_at: '2026-12-19T15:30:00Z',
    status: 'scheduled',
    caption: 'Golden hour shadows across board-formed concrete and travertine.',
    hashtags: ['#architecture', '#minimalism', '#mallorca'],
  },
  {
    id: 'sch_03',
    reel_id: 'reel_07',
    reel_title: 'Studio Portrait Lighting Ratio 4:1',
    platform: 'TikTok',
    scheduled_at: '2026-12-14T18:00:00Z',
    status: 'published',
    caption: 'One key light, one negative fill flag. That is the whole setup.',
    hashtags: ['#studiolighting', '#photography', '#filmmaking'],
  },
  {
    id: 'sch_04',
    reel_id: 'reel_08',
    reel_title: 'Autumn Botanical Conservatory',
    platform: 'Instagram Reels',
    scheduled_at: '2026-12-21T12:00:00Z',
    status: 'draft',
    caption: 'Cast iron and rain inside Glasshouse No. 4.',
    hashtags: ['#botanical', '#architecture', '#london'],
  },
];

export const TEMPLATES_FIXTURES: Template[] = [
  {
    id: 'tpl_01',
    name: 'Architectural Spec Sheet',
    description: 'Slow architectural push-in paired with crisp lower-third coordinate callouts.',
    input_type: 'video',
    duration_sec: 15,
    tone: 'Calm Editorial',
    preset_prompt: 'Showcase spatial geometry with clean sans headers and subtle coordinate captions.',
    scene_count: 3,
    default_palette: ['#050505', '#FAFAFA', '#A1A1AA'],
    usage_count: 412,
  },
  {
    id: 'tpl_02',
    name: 'Macro Hardware Drop',
    description: 'High-contrast product reveal synchronized to percussive 118 BPM cut markers.',
    input_type: 'image',
    duration_sec: 15,
    tone: 'Editorial Precision',
    preset_prompt: 'Sequence 3 macro stills with bold kinetic spec overlays and indigo accent rules.',
    scene_count: 4,
    default_palette: ['#050505', '#818CF8', '#FAFAFA'],
    usage_count: 689,
  },
  {
    id: 'tpl_03',
    name: '60-Second Technical Breakdown',
    description: 'Structured narrative cadence: hook, telemetry metric, mechanism diagram, takeaway.',
    input_type: 'text',
    duration_sec: 30,
    tone: 'Technical Brief',
    preset_prompt: 'Break down a technical workflow into 4 deterministic numbered scenes.',
    scene_count: 4,
    default_palette: ['#0B0B0D', '#818CF8', '#22C55E'],
    usage_count: 294,
  },
  {
    id: 'tpl_04',
    name: 'Culinary Process Study',
    description: 'Warm documentary pacing with exact temperature, weight, and timing markers.',
    input_type: 'image',
    duration_sec: 18,
    tone: 'Documentary',
    preset_prompt: 'Highlight craft ingredients with tabular timing markers and natural film pacing.',
    scene_count: 3,
    default_palette: ['#0B0B0D', '#F59E0B', '#FAFAFA'],
    usage_count: 215,
  },
];

export const GALLERY_FIXTURES: GalleryItem[] = [
  {
    id: 'gal_01',
    title: 'Calibre 09 Titanium Launch Teaser',
    creator_name: 'Elena Vance',
    creator_handle: '@atelier.vance',
    category: 'Product Launch',
    input_type: 'image',
    duration_sec: 15,
    views: 148200,
    remixes: 312,
    thumbnail_url: GENERATED_IMAGES.watches,
    render_url: '/renders/reel_01_calibre09.mp4',
    movie_definition: REELS_FIXTURES[0].movie_definition,
    script: REELS_FIXTURES[0].script,
    accent_hex: '#818CF8',
    created_at: '2026-12-16T14:20:00Z',
  },
  {
    id: 'gal_02',
    title: 'Mallorca Travertine Residence',
    creator_name: 'Studio Solis',
    creator_handle: '@studiosolis',
    category: 'Architecture',
    input_type: 'video',
    duration_sec: 14,
    views: 94500,
    remixes: 184,
    thumbnail_url: GENERATED_IMAGES.architecture,
    render_url: '/renders/reel_02_mallorca.mp4',
    movie_definition: HERO_MOVIE_DEFINITION,
    script: REELS_FIXTURES[1].script,
    accent_hex: '#F59E0B',
    created_at: '2026-12-15T19:05:00Z',
  },
  {
    id: 'gal_03',
    title: '9 Bars · 93°C Espresso Extraction',
    creator_name: 'Koji Takahashi',
    creator_handle: '@koji.roast',
    category: 'Culinary',
    input_type: 'text',
    duration_sec: 18,
    views: 87400,
    remixes: 249,
    thumbnail_url: GENERATED_IMAGES.espresso,
    render_url: '/renders/reel_03_espresso.mp4',
    movie_definition: REELS_FIXTURES[2].movie_definition,
    script: REELS_FIXTURES[2].script,
    accent_hex: '#F59E0B',
    created_at: '2026-12-15T08:10:00Z',
  },
  {
    id: 'gal_04',
    title: 'Kraftwerk Berlin Volumetric Rig',
    creator_name: 'Maren Lindqvist',
    creator_handle: '@maren.stage',
    category: 'Live Events',
    input_type: 'text',
    duration_sec: 12,
    views: 112600,
    remixes: 278,
    thumbnail_url: GENERATED_IMAGES.stage,
    render_url: '/renders/reel_04_kraftwerk.mp4',
    movie_definition: REELS_FIXTURES[3].movie_definition,
    script: REELS_FIXTURES[3].script,
    accent_hex: '#818CF8',
    created_at: '2026-12-14T22:45:00Z',
  },
  {
    id: 'gal_05',
    title: 'Glasshouse No. 4 Rain Study',
    creator_name: 'Clara Beaumont',
    creator_handle: '@clara.archive',
    category: 'Editorial',
    input_type: 'image',
    duration_sec: 15,
    views: 58300,
    remixes: 126,
    thumbnail_url: GENERATED_IMAGES.glasshouse,
    render_url: '/renders/reel_05_glasshouse.mp4',
    movie_definition: REELS_FIXTURES[4].movie_definition,
    script: REELS_FIXTURES[4].script,
    accent_hex: '#22C55E',
    created_at: '2026-12-13T17:30:00Z',
  },
  {
    id: 'gal_06',
    title: 'Studio Portrait 4:1 Key Ratio',
    creator_name: 'Devon Mercer',
    creator_handle: '@devon.optics',
    category: 'Education',
    input_type: 'image',
    duration_sec: 16,
    views: 63800,
    remixes: 192,
    thumbnail_url: GENERATED_IMAGES.portrait,
    render_url: '/renders/reel_07_portrait.mp4',
    movie_definition: REELS_FIXTURES[6].movie_definition,
    script: REELS_FIXTURES[6].script,
    accent_hex: '#818CF8',
    created_at: '2026-12-13T16:15:00Z',
  },
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Starter',
    target_audience: 'For testing JSON-driven rendering',
    monthly_price: 0,
    annual_price: 0,
    credits_per_month: 30,
    max_duration_sec: 15,
    resolution: '1080×1920 @ 30fps',
    features: [
      '30 render credits monthly',
      'Up to 15-second exports',
      'Full JSON movie definition inspector',
      'Public gallery remixing',
      'Standard queue priority',
    ],
    cta_label: 'Start Free',
  },
  {
    id: 'creator',
    name: 'Creator',
    target_audience: 'For independent studios & solo channels',
    monthly_price: 29,
    annual_price: 24,
    credits_per_month: 250,
    max_duration_sec: 60,
    resolution: '1080×1920 @ 60fps',
    features: [
      '250 render credits monthly',
      'Up to 60-second exports at 60fps',
      'Custom typography & brand presets',
      'Multi-platform scheduler',
      'Private workspace & templates',
    ],
    cta_label: 'Choose Creator',
    highlighted: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    target_audience: 'For agencies & automated pipelines',
    monthly_price: 89,
    annual_price: 74,
    credits_per_month: 1200,
    max_duration_sec: 120,
    resolution: '4K Vertical @ 60fps',
    features: [
      '1,200 render credits monthly',
      'Up to 120-second 4K exports',
      'Programmatic REST & webhook API',
      'Dedicated render worker priority',
      'Unlimited team templates & CSV analytics',
    ],
    cta_label: 'Scale with Pro',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't_01',
    name: 'Maya Chen',
    role: 'Head of Creative Systems',
    organization: 'Northlight Commerce',
    quote:
      'Diffusion models kept misspelling our product names. ReelForge writes deterministic JSON timelines that our brand team can actually audit and ship at 60fps.',
    metric_label: '+3.2× weekly output across 4 channels',
    avatar_url: GENERATED_IMAGES.portrait,
  },
  {
    id: 't_02',
    name: 'Lukas Lindner',
    role: 'Founder',
    organization: 'Atelier Nord Architects',
    quote:
      'We feed architectural stills and site notes in, inspect the exact scene timing in the Code tab, and publish spotless vertical reels in under fifteen seconds.',
    metric_label: '11.4s median render time',
  },
  {
    id: 't_03',
    name: 'Sora Takahashi',
    role: 'Growth Lead',
    organization: 'Kinetix Audio',
    quote:
      'Having the literal movie definition alongside the preview changed our workflow. One tweak to a transition keyframe updates every localized cut cleanly.',
    metric_label: '81% average 3-second hold rate',
  },
  {
    id: 't_04',
    name: 'Hannah Okafor',
    role: 'Executive Producer',
    organization: 'Mercer Editorial',
    quote:
      'No hallucinated fingers, no warped typography. Every font weight, hex value, and audio fade renders to the exact pixel we specified.',
    metric_label: 'Zero failed brand QA reviews in Q4',
  },
];

export const CREDIT_USAGE_FIXTURE: CreditUsage = {
  credits_spent: 168,
  credits_remaining: 82,
  monthly_allowance: 250,
  reset_date: '2027-01-01T00:00:00Z',
  plan_name: 'Creator',
  recent_ledger: [
    {
      id: 'led_01',
      action: '60fps High Render (18s)',
      credits: 18,
      timestamp: '2026-12-16T21:10:00Z',
      reel_title: 'Single-Origin Extraction Breakdown',
    },
    {
      id: 'led_02',
      action: '60fps High Render (15s)',
      credits: 15,
      timestamp: '2026-12-16T14:20:00Z',
      reel_title: 'Calibre 09 Titanium Launch Teaser',
    },
    {
      id: 'led_03',
      action: '60fps High Render (14s)',
      credits: 14,
      timestamp: '2026-12-15T19:05:00Z',
      reel_title: 'Mallorca Travertine Residence Tour',
    },
    {
      id: 'led_04',
      action: 'Draft Preview Re-render (16s)',
      credits: 6,
      timestamp: '2026-12-13T16:15:00Z',
      reel_title: 'Studio Portrait Lighting Ratio 4:1',
    },
  ],
};

export const INVOICES_FIXTURE: InvoiceItem[] = [
  { id: 'INV-2026-12', date: '2026-12-01', description: 'Creator Plan · Monthly Renewal', amount_usd: 29, status: 'paid' },
  { id: 'INV-2026-11', date: '2026-11-01', description: 'Creator Plan · Monthly Renewal', amount_usd: 29, status: 'paid' },
  { id: 'INV-2026-10', date: '2026-10-01', description: 'Creator Plan · Monthly Renewal', amount_usd: 29, status: 'paid' },
];

export const ANALYTICS_SERIES = {
  labels: ['Nov 10', 'Nov 17', 'Nov 24', 'Dec 01', 'Dec 08', 'Dec 15'],
  reelsCreated: [14, 19, 24, 21, 31, 38],
  viewsByDay: [42100, 58400, 71200, 68900, 96400, 128600],
  contentSplit: {
    labels: ['Text Prompt', 'Image Sequence', 'Video Cut'],
    values: [44, 34, 22],
  },
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'why-deterministic-json-beats-diffusion-video',
    title: 'Why Deterministic JSON Beats Pixel-Guessing for Brand Reels',
    excerpt:
      'Generative video models hallucinate typography and drift off-brand. Compiling an explicit scene graph into exact frames solves the problem at the root.',
    category: 'Architecture',
    published_at: '2026-12-08',
    read_time: '5 min read',
    author_name: 'Elena Vance',
    author_role: 'Co-Founder & Systems Architect',
    body: [
      'When teams ship short-form video for real products, pixel accuracy is non-negotiable. A single warped digit in a price callout or a jittering serif wordmark sends an edit straight back to revision.',
      'Diffusion video models predict pixels stochastically. ReelForge takes the opposite stance: language intelligence writes a structured, human-auditable JSON movie definition — scenes, timestamps, typography weights, color hexes, and easing curves — and a deterministic compositor renders every single frame cleanly.',
      'Because the intermediate artifact is plain JSON, you can inspect it, diff it in version control, localize copy across twelve markets in milliseconds, or tweak a single easing parameter without re-rolling the entire clip.',
    ],
  },
  {
    slug: 'designing-60fps-vertical-typography',
    title: '60fps Kinetic Typography Rules for Mobile Viewports',
    excerpt:
      'How safe-zone margins, optical line height, and short 280ms slide-up easings boost 3-second retention on mobile feeds.',
    category: 'Craft',
    published_at: '2026-11-24',
    read_time: '4 min read',
    author_name: 'Koji Takahashi',
    author_role: 'Motion Systems Lead',
    body: [
      'Vertical feeds compress attention into the first 900 milliseconds. Heavy drop-shadows and bouncy spring presets clutter the frame and obscure the underlying photography.',
      'In ReelForge templates, headlines settle using an exponential ease-out curve over 280–340ms, aligned strictly within the 1080×1920 safe area away from platform UI chrome.',
    ],
  },
  {
    slug: 'credit-economics-for-video-pipelines',
    title: 'Render Credit Economics: Fast Drafts Before 60fps Masters',
    excerpt:
      'How separating composition previews from final cloud GPU encodes lets creators iterate ten times before spending render credits.',
    category: 'Engineering',
    published_at: '2026-11-11',
    read_time: '6 min read',
    author_name: 'Maren Lindqvist',
    author_role: 'Infrastructure Lead',
    body: [
      'Cloud video rendering consumes real compute. Rather than locking users into blind trial-and-error renders, ReelForge compiles your JSON timeline locally in real time so you only spend credits on verified masters.',
    ],
  },
];
