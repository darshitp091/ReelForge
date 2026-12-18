export type InputType = 'text' | 'image' | 'video';
export type PipelineStage = 'script' | 'composition' | 'render' | 'ready_to_publish' | 'failed';
export type RenderJobStatus = 'queued' | 'rendering' | 'done' | 'failed';
export type SocialPlatform = 'Instagram Reels' | 'TikTok' | 'YouTube Shorts';
export type UserPlan = 'free' | 'creator' | 'pro';

export interface Json2VideoSceneElement {
  type: 'image' | 'video' | 'text' | 'voice' | 'audio';
  src?: string;
  text?: string;
  voice?: string;
  model?: string;
  resize?: 'cover' | 'contain' | 'fit';
  zoom?: number;
  style?: string;
  settings?: Record<string, unknown>;
  // Deterministic preview helper fields
  position?: { x: number; y: number };
  fontSize?: number;
  color?: string;
  start?: number;
  duration?: number;
  animation?: string;
}

export interface Json2VideoScene {
  id?: string;
  comment?: string;
  duration?: number;
  'background-color'?: string;
  background_color?: string;
  elements: Json2VideoSceneElement[];
}

export interface Json2VideoMovieDefinition {
  resolution: string;
  width?: number;
  height?: number;
  aspect_ratio?: string;
  model?: string;
  quality: 'high' | 'medium' | 'draft';
  fps?: 60 | 30 | 24;
  id?: string;
  'client-data'?: Record<string, unknown>;
  elements?: Array<{
    type: 'subtitles';
    language: string;
    model: 'default' | 'whisper';
    settings: Record<string, unknown>;
  }>;
  scenes: Json2VideoScene[];
  exports?: Array<{
    destinations: Array<{
      type: 'webhook';
      endpoint: string;
      'content-type': 'json';
    }>;
  }>;
}

export interface ReelsRow {
  id: string;
  user_id: string;
  title: string;
  input_type: InputType;
  prompt: string;
  tone: string;
  duration_sec: number;
  source_media_url: string | null;
  pct: number;
  stage: PipelineStage;
  live: boolean;
  script: string;
  movie_definition: Json2VideoMovieDefinition;
  render_url: string | null;
  thumbnail_url: string;
  is_public: boolean;
  category: string;
  views: number;
  completion_rate: number;
  created_at: string;
  updated_at: string;
}

export interface RenderJobRow {
  id: string;
  reel_id: string;
  user_id: string;
  json2video_movie_id: string;
  status: RenderJobStatus;
  attempts: number;
  error_message: string | null;
  credit_cost: number;
  created_at: string;
  updated_at: string;
}

export interface ActivityRow {
  id: string;
  reel_id: string;
  user_id: string;
  reel_title?: string;
  stage: PipelineStage;
  status: 'completed' | 'in_progress' | 'warning' | 'failed';
  message: string;
  duration_ms: number;
  created_at: string;
}

export interface CreditUsageRow {
  id: string;
  user_id: string;
  reel_id: string;
  render_job_id: string | null;
  credits_used: number;
  action: string;
  remaining_account_balance: number;
  created_at: string;
}

export interface ScheduleRow {
  id: string;
  user_id: string;
  reel_id: string;
  reel_title: string;
  platform: SocialPlatform;
  scheduled_at: string;
  status: 'scheduled' | 'published' | 'draft';
  caption: string;
  hashtags: string[];
  created_at: string;
}

export interface TemplateRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  input_type: InputType;
  duration_sec: number;
  tone: string;
  preset_prompt: string;
  scene_count: number;
  default_palette: string[];
  usage_count: number;
  created_at: string;
}

export interface UserSession {
  id: string;
  email: string;
  name: string;
  plan: UserPlan;
  monthly_cap_reels: number;
}
