-- ReelForge Supabase PostgreSQL + Realtime + Storage Schema
-- Paste directly into the Supabase Dashboard -> SQL Editor and run once.

-- 1. Tables (column shapes match server/types.ts & server/lib/store.ts)

create table if not exists public.reels (
  id text primary key,
  user_id text not null,
  title text not null,
  input_type text not null check (input_type in ('text', 'image', 'video')),
  prompt text not null default '',
  tone text not null default 'Editorial Precision',
  duration_sec integer not null default 15 check (duration_sec between 6 and 120),
  source_media_url text,
  pct integer not null default 0 check (pct between 0 and 100),
  stage text not null default 'script' check (stage in ('script', 'composition', 'render', 'ready_to_publish', 'failed')),
  live boolean not null default false,
  script text not null default '',
  movie_definition jsonb not null default '{}'::jsonb,
  render_url text,
  thumbnail_url text not null default '',
  is_public boolean not null default false,
  category text not null default 'Custom',
  views integer not null default 0 check (views >= 0),
  completion_rate numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.render_jobs (
  id text primary key,
  reel_id text not null references public.reels(id) on delete cascade,
  user_id text not null,
  json2video_movie_id text not null,
  status text not null check (status in ('queued', 'rendering', 'done', 'failed')),
  attempts integer not null default 1 check (attempts >= 1),
  error_message text,
  credit_cost integer not null default 0 check (credit_cost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity (
  id text primary key,
  reel_id text not null references public.reels(id) on delete cascade,
  user_id text not null,
  reel_title text,
  stage text not null check (stage in ('script', 'composition', 'render', 'ready_to_publish', 'failed')),
  status text not null check (status in ('completed', 'in_progress', 'warning', 'failed')),
  message text not null,
  duration_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.credit_usage (
  id text primary key,
  user_id text not null,
  reel_id text not null references public.reels(id) on delete cascade,
  render_job_id text references public.render_jobs(id) on delete set null,
  credits_used integer not null default 0 check (credits_used >= 0),
  action text not null,
  remaining_account_balance integer not null default 600 check (remaining_account_balance >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.schedules (
  id text primary key,
  user_id text not null,
  reel_id text not null references public.reels(id) on delete cascade,
  reel_title text not null,
  platform text not null check (platform in ('Instagram Reels', 'TikTok', 'YouTube Shorts')),
  scheduled_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'published', 'draft')),
  caption text not null default '',
  hashtags text[] not null default '{}'::text[],
  created_at timestamptz not null default now()
);

create table if not exists public.templates (
  id text primary key,
  user_id text not null,
  name text not null,
  description text not null default '',
  input_type text not null default 'text' check (input_type in ('text', 'image', 'video')),
  duration_sec integer not null default 15 check (duration_sec between 6 and 120),
  tone text not null default 'Editorial Precision',
  preset_prompt text not null default '',
  scene_count integer not null default 3 check (scene_count between 1 and 12),
  default_palette text[] not null default '{}'::text[],
  usage_count integer not null default 0 check (usage_count >= 0),
  created_at timestamptz not null default now()
);

-- 2. Indexes for Studio queries, Gallery pagination, & Webhook lookups

create index if not exists idx_reels_user_created on public.reels (user_id, created_at desc);
create index if not exists idx_reels_public_gallery on public.reels (is_public, category, created_at desc) where is_public = true;
create index if not exists idx_render_jobs_movie_id on public.render_jobs (json2video_movie_id);
create index if not exists idx_render_jobs_reel_id on public.render_jobs (reel_id, created_at desc);
create index if not exists idx_activity_user_created on public.activity (user_id, created_at desc);
create index if not exists idx_activity_reel_id on public.activity (reel_id, created_at desc);
create index if not exists idx_credit_usage_user_created on public.credit_usage (user_id, created_at desc);
create index if not exists idx_schedules_user_date on public.schedules (user_id, scheduled_at asc);
create index if not exists idx_templates_user_created on public.templates (user_id, created_at desc);

-- 3. Automatic updated_at trigger

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_reels_updated_at on public.reels;
create trigger trg_reels_updated_at
  before update on public.reels
  for each row execute function public.set_updated_at();

drop trigger if exists trg_render_jobs_updated_at on public.render_jobs;
create trigger trg_render_jobs_updated_at
  before update on public.render_jobs
  for each row execute function public.set_updated_at();

-- 4. PostgreSQL Schema & Table Privileges + Row Level Security (RLS)

grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all routines in schema public to service_role;

grant select on public.reels to anon;
grant select, insert, update, delete on public.reels to authenticated;
grant select on public.render_jobs, public.activity, public.credit_usage to authenticated;
grant select, insert, update, delete on public.schedules, public.templates to authenticated;

alter table public.reels enable row level security;
alter table public.render_jobs enable row level security;
alter table public.activity enable row level security;
alter table public.credit_usage enable row level security;
alter table public.schedules enable row level security;
alter table public.templates enable row level security;

-- Reels: public gallery items readable by anyone; owners manage their own rows
drop policy if exists "reels_select_public_or_owner" on public.reels;
create policy "reels_select_public_or_owner"
  on public.reels for select
  using (is_public = true or auth.uid()::text = user_id);

drop policy if exists "reels_insert_owner" on public.reels;
create policy "reels_insert_owner"
  on public.reels for insert
  to authenticated
  with check (auth.uid()::text = user_id);

drop policy if exists "reels_update_owner" on public.reels;
create policy "reels_update_owner"
  on public.reels for update
  to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

drop policy if exists "reels_delete_owner" on public.reels;
create policy "reels_delete_owner"
  on public.reels for delete
  to authenticated
  using (auth.uid()::text = user_id);

-- Render jobs: owner read-only (writes happen via server service role & webhooks)
drop policy if exists "render_jobs_select_owner" on public.render_jobs;
create policy "render_jobs_select_owner"
  on public.render_jobs for select
  to authenticated
  using (auth.uid()::text = user_id);

-- Activity: owner read-only (writes happen via server pipeline)
drop policy if exists "activity_select_owner" on public.activity;
create policy "activity_select_owner"
  on public.activity for select
  to authenticated
  using (auth.uid()::text = user_id);

-- Credit usage: owner read-only (writes happen via server render billing)
drop policy if exists "credit_usage_select_owner" on public.credit_usage;
create policy "credit_usage_select_owner"
  on public.credit_usage for select
  to authenticated
  using (auth.uid()::text = user_id);

-- Schedules: full owner CRUD
drop policy if exists "schedules_owner_all" on public.schedules;
create policy "schedules_owner_all"
  on public.schedules for all
  to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- Templates: full owner CRUD
drop policy if exists "templates_owner_all" on public.templates;
create policy "templates_owner_all"
  on public.templates for all
  to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- 5. Supabase Realtime (required for live pipeline progress in Studio)

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reels'
  ) then
    alter publication supabase_realtime add table public.reels;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'render_jobs'
  ) then
    alter publication supabase_realtime add table public.render_jobs;
  end if;
end $$;

-- 6. Storage bucket for user uploads (`reel-inputs` used in server/routes/reels.ts)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'reel-inputs',
  'reel-inputs',
  true,
  52428800, -- 50 MB max per upload
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
)
on conflict (id) do nothing;

drop policy if exists "reel_inputs_public_read" on storage.objects;
create policy "reel_inputs_public_read"
  on storage.objects for select
  using (bucket_id = 'reel-inputs');

drop policy if exists "reel_inputs_auth_insert" on storage.objects;
create policy "reel_inputs_auth_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'reel-inputs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "reel_inputs_auth_delete" on storage.objects;
create policy "reel_inputs_auth_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'reel-inputs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
