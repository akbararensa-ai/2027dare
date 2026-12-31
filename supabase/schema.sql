-- Dear 2027 — Letters to the Sky
-- Complete Supabase PostgreSQL Schema & Realtime Configuration

create extension if not exists pgcrypto;

-- 1. Wishes table
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  display_name text not null default '' check (char_length(display_name) <= 60),
  is_anonymous boolean not null default false,
  country text not null default '' check (char_length(country) <= 60),
  message text not null check (char_length(message) between 2 and 500),
  youtube_url text not null default '' check (
    youtube_url = '' or youtube_url ~* '^https://(www\.|m\.|music\.)?(youtube\.com|youtu\.be)/'
  ),
  youtube_video_id text not null default '' check (
    youtube_video_id = '' or youtube_video_id ~ '^[a-zA-Z0-9_-]{11}$'
  ),
  youtube_title text not null default '' check (char_length(youtube_title) <= 160),
  star_color text not null default '#F4C97A' check (
    star_color in ('#F7F3E8', '#F4C97A', '#A7D8FF', '#F2B5C7', '#CBB5F7', '#9CE5D0')
  ),
  coord_x double precision not null check (coord_x between -2400 and 2400),
  coord_y double precision not null check (coord_y between -1400 and 1400),
  brightness double precision not null default 1.0 check (brightness between 0.5 and 1.5),
  reaction_count integer not null default 0 check (reaction_count >= 0),
  report_count integer not null default 0 check (report_count >= 0),
  moderation_status text not null default 'approved' check (
    moderation_status in ('approved', 'pending', 'hidden', 'rejected')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wishes_status_created_at
  on public.wishes (moderation_status, created_at desc);

create index if not exists idx_wishes_country
  on public.wishes (country) where moderation_status = 'approved' and country <> '';

create index if not exists idx_wishes_reaction_count
  on public.wishes (reaction_count desc) where moderation_status = 'approved';

-- 2. Reactions table (one star reaction per anonymous visitor ID per wish)
create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  visitor_id text not null check (visitor_id ~ '^[a-zA-Z0-9_-]{8,64}$'),
  created_at timestamptz not null default now(),
  unique (wish_id, visitor_id)
);

create index if not exists idx_reactions_wish_id on public.reactions (wish_id);

-- Automatically maintain wishes.reaction_count on insert/delete
create or replace function public.sync_wish_reaction_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.wishes
      set reaction_count = reaction_count + 1,
          updated_at = now()
      where id = new.wish_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.wishes
      set reaction_count = greatest(0, reaction_count - 1),
          updated_at = now()
      where id = old.wish_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_wish_reaction_count on public.reactions;
create trigger trg_sync_wish_reaction_count
  after insert or delete on public.reactions
  for each row execute function public.sync_wish_reaction_count();

-- 3. Reports table (private moderation queue)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  reason text not null check (reason in ('spam', 'harassment', 'inappropriate', 'other')),
  details text not null default '' check (char_length(details) <= 300),
  reporter_visitor_id text not null check (reporter_visitor_id ~ '^[a-zA-Z0-9_-]{8,64}$'),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status_created_at
  on public.reports (status, created_at desc);

-- 4. Visitor sessions table (anonymous presence, never stores IP addresses)
create table if not exists public.visitor_sessions (
  session_id text primary key check (session_id ~ '^[a-zA-Z0-9_-]{8,64}$'),
  language text not null default 'en' check (language in ('en', 'id')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- 5. Event settings singleton table
create table if not exists public.event_settings (
  id integer primary key default 1 check (id = 1),
  target_iso text not null default '2027-01-01T00:00:00+07:00',
  timezone text not null default 'WIB (UTC+7)',
  submissions_enabled boolean not null default true,
  auto_approve boolean not null default true,
  celebration_active boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.event_settings (id) values (1) on conflict (id) do nothing;

-- 6. Admin allowlist table linked to Supabase Auth users
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_wishes_updated_at on public.wishes;
create trigger trg_wishes_updated_at
  before update on public.wishes
  for each row execute function public.set_updated_at();

-- Enable Supabase Realtime for live sky updates
alter publication supabase_realtime add table public.wishes;
alter publication supabase_realtime add table public.event_settings;
