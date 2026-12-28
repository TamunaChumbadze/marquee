-- MARQUEE | Supabase / PostgreSQL database foundation
-- Roadmap: MARQUEE_Project_Roadmap_v2.0 (2026-12-07)
-- Target: Supabase PostgreSQL. This is a FUTURE cloud schema, not the current
-- Expo SQLite database. Keep the app local-first and migrate/sync deliberately.
--
-- Apply to a NEW Supabase project (SQL Editor). Review before production use.
-- Supabase Auth owns authentication; public.profiles references auth.users.
-- TMDB is a metadata provider, not Marquee's primary database.

begin;

create extension if not exists pgcrypto;

-- ---------- ENUMS ----------
do $$ begin
  create type public.media_type as enum ('movie', 'series');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.media_source as enum ('tmdb', 'custom');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.library_status as enum ('planned', 'watching', 'completed', 'paused', 'dropped');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.release_kind as enum ('movie_premiere', 'season_premiere', 'episode', 'theatrical', 'streaming');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.notification_kind as enum ('movie_release', 'new_episode', 'new_season', 'upcoming_reminder', 'watchlist_update', 'social');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

-- ---------- SHARED MEDIA CATALOG ----------
-- TMDB items are shared by (tmdb_id, type). Custom entries are private to owner_id.
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  source public.media_source not null,
  type public.media_type not null,
  tmdb_id bigint,
  owner_id uuid references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  original_title text,
  release_date date,
  first_air_date date,
  last_air_date date,
  overview text,
  poster_path text,
  backdrop_path text,
  genre_ids integer[] not null default '{}',
  runtime_minutes integer check (runtime_minutes is null or runtime_minutes > 0),
  number_of_seasons integer check (number_of_seasons is null or number_of_seasons >= 0),
  number_of_episodes integer check (number_of_episodes is null or number_of_episodes >= 0),
  director text,
  creators text[] not null default '{}',
  cast_names text[] not null default '{}',
  original_language text,
  tmdb_vote_average numeric(4,2) check (tmdb_vote_average is null or tmdb_vote_average between 0 and 10),
  tmdb_vote_count integer check (tmdb_vote_count is null or tmdb_vote_count >= 0),
  metadata_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_source_owner_check check (
    (source = 'tmdb' and tmdb_id is not null and owner_id is null)
    or
    (source = 'custom' and tmdb_id is null and owner_id is not null)
  )
);
create unique index if not exists media_tmdb_identity_uq
  on public.media (tmdb_id, type) where source = 'tmdb';
create index if not exists media_owner_idx on public.media(owner_id) where owner_id is not null;
create index if not exists media_title_search_idx on public.media using gin (to_tsvector('simple', title));

-- ---------- USER PROFILE & PREFERENCES ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  bio text check (bio is null or length(bio) <= 500),
  favorite_genres integer[] not null default '{}',
  favorite_media_ids uuid[] not null default '{}',
  profile_is_public boolean not null default true,
  library_is_public boolean not null default false,
  ratings_are_public boolean not null default false,
  watch_history_is_public boolean not null default false,
  statistics_are_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[A-Za-z0-9_]{3,24}$')
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_language text not null default 'en',
  region_code text,
  timezone text not null default 'UTC',
  theme text not null default 'system' check (theme in ('light','dark','system')),
  accent_color text,
  preferred_genres integer[] not null default '{}',
  preferred_moods text[] not null default '{}',
  recommendation_settings jsonb not null default '{}'::jsonb,
  notification_settings jsonb not null default '{}'::jsonb,
  ai_personalization_enabled boolean not null default false,
  ai_private_notes_analysis_consent boolean not null default false,
  ai_cross_user_anonymized_consent boolean not null default false,
  consent_updated_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Create a profile automatically when Supabase Auth creates a user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'username',''),
    nullif(new.raw_user_meta_data ->> 'display_name','')
  )
  on conflict (id) do nothing;
  insert into public.user_preferences (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_marquee on auth.users;
create trigger on_auth_user_created_marquee
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- ---------- PERSONAL LIBRARY ----------
create table if not exists public.library_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id uuid not null references public.media(id) on delete cascade,
  status public.library_status not null default 'planned',
  personal_rating numeric(3,1) check (personal_rating is null or personal_rating between 0 and 10),
  is_rating_public boolean not null default false,
  personal_note text, -- private by design; never expose via public views/API
  started_at date,
  completed_at date,
  added_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, media_id),
  constraint library_dates_check check (completed_at is null or started_at is null or completed_at >= started_at)
);
create index if not exists library_user_status_idx on public.library_entries(user_id, status);
create index if not exists library_user_added_idx on public.library_entries(user_id, added_at desc);

-- Each viewing is a separate row. Rewatches increase total watches, not unique titles.
create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  library_entry_id uuid not null references public.library_entries(id) on delete cascade,
  watched_at timestamptz not null default now(),
  watch_rating numeric(3,1) check (watch_rating is null or watch_rating between 0 and 10),
  watch_note text, -- private
  created_at timestamptz not null default now()
);
create index if not exists watch_history_entry_date_idx on public.watch_history(library_entry_id, watched_at desc);

-- ---------- SERIES SEASONS / EPISODES ----------
-- Catalog metadata can be refreshed from TMDB. User progress is stored separately.
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media(id) on delete cascade,
  tmdb_season_id bigint,
  season_number integer not null check (season_number >= 0),
  name text,
  overview text,
  poster_path text,
  air_date date,
  episode_count integer check (episode_count is null or episode_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(media_id, season_number)
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  tmdb_episode_id bigint,
  episode_number integer not null check (episode_number > 0),
  name text not null,
  overview text,
  still_path text,
  air_date date,
  runtime_minutes integer check (runtime_minutes is null or runtime_minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(season_id, episode_number)
);

create table if not exists public.episode_progress (
  id uuid primary key default gen_random_uuid(),
  library_entry_id uuid not null references public.library_entries(id) on delete cascade,
  episode_id uuid not null references public.episodes(id) on delete cascade,
  is_watched boolean not null default false,
  watched_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(library_entry_id, episode_id),
  constraint episode_watched_timestamp_check check (
    (is_watched = false and watched_at is null) or is_watched = true
  )
);
create index if not exists episode_progress_entry_idx on public.episode_progress(library_entry_id);

-- ---------- RELEASE CALENDAR ----------
-- Global release facts are catalog data; personal calendar selections are user-owned.
create table if not exists public.release_events (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media(id) on delete cascade,
  season_id uuid references public.seasons(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete cascade,
  kind public.release_kind not null,
  release_at timestamptz,
  release_date date,
  region_code text,
  timezone text,
  is_date_confirmed boolean not null default false,
  source_name text not null default 'tmdb',
  source_external_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint release_event_target_check check (
    (episode_id is not null)::int + (season_id is not null)::int <= 1
  )
);
create index if not exists release_events_date_idx on public.release_events(release_date, region_code);

create table if not exists public.user_calendar_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id uuid not null references public.media(id) on delete cascade,
  remind_before_minutes integer check (remind_before_minutes is null or remind_before_minutes >= 0),
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  primary key(user_id, media_id)
);

-- ---------- NOTIFICATIONS ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind public.notification_kind not null,
  title text not null,
  body text,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  scheduled_for timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_unread_idx on public.notifications(user_id, created_at desc) where read_at is null;

-- ---------- COMMUNITY ----------
-- Public comments are separate from private library notes.
-- A comment targets exactly one of media, season or episode; replies use parent_comment_id.
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id uuid references public.media(id) on delete cascade,
  season_id uuid references public.seasons(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete cascade,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  content text not null check (length(trim(content)) between 1 and 5000),
  has_spoiler boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint comment_one_target check (
    (media_id is not null)::int + (season_id is not null)::int + (episode_id is not null)::int = 1
  )
);
create index if not exists comments_media_date_idx on public.comments(media_id, created_at desc);
create index if not exists comments_user_date_idx on public.comments(user_id, created_at desc);

create table if not exists public.comment_likes (
  user_id uuid not null references auth.users(id) on delete cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, comment_id)
);

create table if not exists public.user_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  followed_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(follower_id, followed_id),
  constraint no_self_follow check (follower_id <> followed_id)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(blocker_id, blocked_id),
  constraint no_self_block check (blocker_id <> blocked_id)
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reported_user_id uuid references auth.users(id) on delete cascade,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint report_target_check check (comment_id is not null or reported_user_id is not null)
);

-- ---------- PRIVACY-PRESERVING AI CONSENT ----------
-- Consent is explicit and off by default. Raw personal notes remain private.
-- Do not expose personal_note through community queries or public views.
create table if not exists public.ai_data_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  private_notes_analysis_enabled boolean not null default false,
  anonymized_cross_user_insights_enabled boolean not null default false,
  consent_version text,
  granted_at timestamptz,
  revoked_at timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------- UPDATED_AT ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql
as $$ begin new.updated_at = now(); return new; end; $$;

do $$ declare t text; begin
  foreach t in array array['media','profiles','user_preferences','library_entries','seasons','episodes','episode_progress','release_events','comments','ai_data_consents'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- ROW LEVEL SECURITY ----------
-- Default-deny via RLS. Add policies per table; users can only mutate their own rows.
alter table public.media enable row level security;
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.library_entries enable row level security;
alter table public.watch_history enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.episode_progress enable row level security;
alter table public.release_events enable row level security;
alter table public.user_calendar_items enable row level security;
alter table public.notifications enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.user_follows enable row level security;
alter table public.user_blocks enable row level security;
alter table public.content_reports enable row level security;
alter table public.ai_data_consents enable row level security;

-- Catalog: TMDB catalog rows readable by signed-in users; custom media only by owner.
drop policy if exists "media_select_catalog_or_owner" on public.media;
create policy "media_select_catalog_or_owner" on public.media for select to authenticated
using (source = 'tmdb' or owner_id = auth.uid());
drop policy if exists "media_insert_custom_owner" on public.media;
create policy "media_insert_custom_owner" on public.media for insert to authenticated
with check (source = 'custom' and owner_id = auth.uid());
drop policy if exists "media_update_custom_owner" on public.media;
create policy "media_update_custom_owner" on public.media for update to authenticated
using (source = 'custom' and owner_id = auth.uid())
with check (source = 'custom' and owner_id = auth.uid());
drop policy if exists "media_delete_custom_owner" on public.media;
create policy "media_delete_custom_owner" on public.media for delete to authenticated
using (source = 'custom' and owner_id = auth.uid());

-- Profile: public profile readable when public; owner always has full access.
drop policy if exists "profiles_select_visibility" on public.profiles;
create policy "profiles_select_visibility" on public.profiles for select to authenticated
using (id = auth.uid() or profile_is_public);
drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles for insert to authenticated
with check (id = auth.uid());
drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "preferences_owner_all" on public.user_preferences;
create policy "preferences_owner_all" on public.user_preferences for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Personal library, private notes, watch history and episode progress: owner only.
drop policy if exists "library_owner_all" on public.library_entries;
create policy "library_owner_all" on public.library_entries for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "watch_history_owner_all" on public.watch_history;
create policy "watch_history_owner_all" on public.watch_history for all to authenticated
using (exists (select 1 from public.library_entries le where le.id = library_entry_id and le.user_id = auth.uid()))
with check (exists (select 1 from public.library_entries le where le.id = library_entry_id and le.user_id = auth.uid()));
drop policy if exists "episode_progress_owner_all" on public.episode_progress;
create policy "episode_progress_owner_all" on public.episode_progress for all to authenticated
using (exists (select 1 from public.library_entries le where le.id = library_entry_id and le.user_id = auth.uid()))
with check (exists (select 1 from public.library_entries le where le.id = library_entry_id and le.user_id = auth.uid()));

-- Season/episode catalog follows media visibility.
drop policy if exists "seasons_select_visible_media" on public.seasons;
create policy "seasons_select_visible_media" on public.seasons for select to authenticated
using (exists (select 1 from public.media m where m.id = media_id and (m.source = 'tmdb' or m.owner_id = auth.uid())));
drop policy if exists "episodes_select_visible_media" on public.episodes;
create policy "episodes_select_visible_media" on public.episodes for select to authenticated
using (exists (
  select 1 from public.seasons s join public.media m on m.id = s.media_id
  where s.id = season_id and (m.source = 'tmdb' or m.owner_id = auth.uid())
));

-- Global release events are readable; only service role should write catalog schedules.
drop policy if exists "release_events_read_authenticated" on public.release_events;
create policy "release_events_read_authenticated" on public.release_events for select to authenticated using (true);
drop policy if exists "calendar_items_owner_all" on public.user_calendar_items;
create policy "calendar_items_owner_all" on public.user_calendar_items for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notifications_owner_all" on public.notifications;
create policy "notifications_owner_all" on public.notifications for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Public comments are visible to signed-in users; users manage only their own comments.
drop policy if exists "comments_select_public_or_owner" on public.comments;
create policy "comments_select_public_or_owner" on public.comments for select to authenticated
using (
  user_id = auth.uid()
  or (
    is_hidden = false
    and exists (select 1 from public.profiles p where p.id = user_id and p.profile_is_public)
  )
);
drop policy if exists "comments_insert_self" on public.comments;
create policy "comments_insert_self" on public.comments for insert to authenticated
with check (user_id = auth.uid());
drop policy if exists "comments_update_self" on public.comments;
create policy "comments_update_self" on public.comments for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "comments_delete_self" on public.comments;
create policy "comments_delete_self" on public.comments for delete to authenticated
using (user_id = auth.uid());

drop policy if exists "likes_select_authenticated" on public.comment_likes;
create policy "likes_select_authenticated" on public.comment_likes for select to authenticated using (true);
drop policy if exists "likes_owner_all" on public.comment_likes;
create policy "likes_owner_all" on public.comment_likes for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "follows_select_authenticated" on public.user_follows;
create policy "follows_select_authenticated" on public.user_follows for select to authenticated using (true);
drop policy if exists "follows_owner_all" on public.user_follows;
create policy "follows_owner_all" on public.user_follows for all to authenticated
using (follower_id = auth.uid()) with check (follower_id = auth.uid());

drop policy if exists "blocks_owner_all" on public.user_blocks;
create policy "blocks_owner_all" on public.user_blocks for all to authenticated
using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

drop policy if exists "reports_insert_self" on public.content_reports;
create policy "reports_insert_self" on public.content_reports for insert to authenticated
with check (reporter_id = auth.uid());
drop policy if exists "reports_select_reporter" on public.content_reports;
create policy "reports_select_reporter" on public.content_reports for select to authenticated
using (reporter_id = auth.uid());

drop policy if exists "ai_consents_owner_all" on public.ai_data_consents;
create policy "ai_consents_owner_all" on public.ai_data_consents for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- NOTES FOR IMPLEMENTATION ----------
-- 1) Do not put Supabase service_role keys in the mobile app.
-- 2) Do not expose library_entries.personal_note through public/community endpoints.
-- 3) Community ratings must aggregate only personal_rating rows where is_rating_public=true.
-- 4) Validate episode air_date <= current_date before allowing a watched toggle in app logic
--    (and preferably enforce via a trusted server-side function for cloud writes).
-- 5) A series LibraryEntry is unique per user/media. Rewatches go to watch_history.
-- 6) Series status may be derived from episode_progress, except explicit paused/dropped.
-- 7) Mood is not a TMDB genre; store user mood preferences separately from genre IDs.
-- 8) Calendar release records need region/timezone and is_date_confirmed; do not imply
--    unconfirmed dates are definite.
-- 9) This schema is a foundation. Add RPCs/views for privacy-aware public ratings,
--    statistics, calendar feeds, moderation, and safe exports before production.
-- 10) Migration plan: existing Expo SQLite stays primary in P1. P2 adds Supabase Auth
--     and cloud tables; migrate/sync per-user data only after identity + conflict rules
--     are implemented and tested. Do not replace marquee.db by running this SQL.

commit;
