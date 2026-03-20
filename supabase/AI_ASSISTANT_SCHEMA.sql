-- ================================================================
-- AI ASSISTANT SCHEMA FOR VIBRATIONAL IDENTITY
-- Run this after SETUP_DATABASE.sql and ADD_OWN_PROFILE_COLUMNS.sql
-- ================================================================

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ================================================================
-- PROFILE SNAPSHOTS
-- Stores the lean AI-ready context for a person so chat turns stay
-- small and cheap.
-- ================================================================

create table if not exists assistant_profile_snapshots (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  profile_kind          text not null check (profile_kind in ('own_profile', 'saved_profile')),
  saved_profile_id      uuid references saved_profiles(id) on delete cascade,
  profile_label         text not null default '',
  chart_json            jsonb not null default '{}'::jsonb,
  active_cycles_json    jsonb not null default '{}'::jsonb,
  profile_snapshot_json jsonb not null default '{}'::jsonb,
  meaning_keys          jsonb not null default '[]'::jsonb,
  snapshot_version      integer not null default 1,
  last_rebuilt_at       timestamptz not null default now(),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create unique index if not exists assistant_profile_snapshots_one_own_profile
  on assistant_profile_snapshots (user_id)
  where profile_kind = 'own_profile';

create unique index if not exists assistant_profile_snapshots_saved_profile_unique
  on assistant_profile_snapshots (saved_profile_id)
  where saved_profile_id is not null;

create index if not exists assistant_profile_snapshots_user_idx
  on assistant_profile_snapshots (user_id, updated_at desc);

alter table assistant_profile_snapshots enable row level security;

drop policy if exists "Select own assistant snapshots" on assistant_profile_snapshots;
drop policy if exists "Insert own assistant snapshots" on assistant_profile_snapshots;
drop policy if exists "Update own assistant snapshots" on assistant_profile_snapshots;
drop policy if exists "Delete own assistant snapshots" on assistant_profile_snapshots;

create policy "Select own assistant snapshots"
  on assistant_profile_snapshots for select
  using (auth.uid() = user_id);

create policy "Insert own assistant snapshots"
  on assistant_profile_snapshots for insert
  with check (auth.uid() = user_id);

create policy "Update own assistant snapshots"
  on assistant_profile_snapshots for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Delete own assistant snapshots"
  on assistant_profile_snapshots for delete
  using (auth.uid() = user_id);

drop trigger if exists assistant_profile_snapshots_updated_at on assistant_profile_snapshots;
create trigger assistant_profile_snapshots_updated_at
before update on assistant_profile_snapshots
for each row execute procedure public.set_updated_at();

-- ================================================================
-- MEANING LIBRARY
-- Canonical interpretation snippets. Service role / edge functions
-- should read this, not the browser.
-- ================================================================

create table if not exists assistant_meaning_library (
  id            uuid primary key default gen_random_uuid(),
  domain        text not null,
  lookup_key    text not null unique,
  title         text not null default '',
  summary_short text not null default '',
  summary_full  text not null default '',
  metadata_json jsonb not null default '{}'::jsonb,
  source_file   text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists assistant_meaning_library_domain_idx
  on assistant_meaning_library (domain, lookup_key);

alter table assistant_meaning_library enable row level security;

drop trigger if exists assistant_meaning_library_updated_at on assistant_meaning_library;
create trigger assistant_meaning_library_updated_at
before update on assistant_meaning_library
for each row execute procedure public.set_updated_at();

-- ================================================================
-- CHAT SESSIONS / MESSAGES
-- ================================================================

create table if not exists assistant_sessions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  profile_snapshot_id uuid not null references assistant_profile_snapshots(id) on delete cascade,
  title               text not null default '',
  status              text not null default 'active',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists assistant_sessions_user_idx
  on assistant_sessions (user_id, updated_at desc);

alter table assistant_sessions enable row level security;

drop policy if exists "Select own assistant sessions" on assistant_sessions;
drop policy if exists "Insert own assistant sessions" on assistant_sessions;
drop policy if exists "Update own assistant sessions" on assistant_sessions;
drop policy if exists "Delete own assistant sessions" on assistant_sessions;

create policy "Select own assistant sessions"
  on assistant_sessions for select
  using (auth.uid() = user_id);

create policy "Insert own assistant sessions"
  on assistant_sessions for insert
  with check (auth.uid() = user_id);

create policy "Update own assistant sessions"
  on assistant_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Delete own assistant sessions"
  on assistant_sessions for delete
  using (auth.uid() = user_id);

drop trigger if exists assistant_sessions_updated_at on assistant_sessions;
create trigger assistant_sessions_updated_at
before update on assistant_sessions
for each row execute procedure public.set_updated_at();

create table if not exists assistant_messages (
  id                  uuid primary key default gen_random_uuid(),
  session_id          uuid not null references assistant_sessions(id) on delete cascade,
  user_id             uuid not null references auth.users(id) on delete cascade,
  profile_snapshot_id uuid not null references assistant_profile_snapshots(id) on delete cascade,
  role                text not null check (role in ('user', 'assistant', 'system')),
  content             text not null default '',
  token_estimate      integer not null default 0,
  created_at          timestamptz not null default now()
);

create index if not exists assistant_messages_session_idx
  on assistant_messages (session_id, created_at asc);

alter table assistant_messages enable row level security;

drop policy if exists "Select own assistant messages" on assistant_messages;
drop policy if exists "Insert own assistant messages" on assistant_messages;
drop policy if exists "Delete own assistant messages" on assistant_messages;

create policy "Select own assistant messages"
  on assistant_messages for select
  using (auth.uid() = user_id);

create policy "Insert own assistant messages"
  on assistant_messages for insert
  with check (auth.uid() = user_id);

create policy "Delete own assistant messages"
  on assistant_messages for delete
  using (auth.uid() = user_id);

-- ================================================================
-- MEMORY ITEMS / ROLLUPS
-- ================================================================

create table if not exists assistant_memory_items (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  profile_snapshot_id uuid not null references assistant_profile_snapshots(id) on delete cascade,
  memory_type         text not null check (memory_type in ('stable', 'adaptive', 'situational', 'open_loop')),
  statement           text not null,
  evidence_json       jsonb not null default '[]'::jsonb,
  confidence          numeric(4,3) not null default 0.500,
  times_confirmed     integer not null default 1,
  active              boolean not null default true,
  expires_at          timestamptz,
  last_seen           timestamptz not null default now(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists assistant_memory_items_profile_idx
  on assistant_memory_items (profile_snapshot_id, active, confidence desc, last_seen desc);

alter table assistant_memory_items enable row level security;

drop policy if exists "Select own assistant memory" on assistant_memory_items;
drop policy if exists "Insert own assistant memory" on assistant_memory_items;
drop policy if exists "Update own assistant memory" on assistant_memory_items;
drop policy if exists "Delete own assistant memory" on assistant_memory_items;

create policy "Select own assistant memory"
  on assistant_memory_items for select
  using (auth.uid() = user_id);

create policy "Insert own assistant memory"
  on assistant_memory_items for insert
  with check (auth.uid() = user_id);

create policy "Update own assistant memory"
  on assistant_memory_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Delete own assistant memory"
  on assistant_memory_items for delete
  using (auth.uid() = user_id);

drop trigger if exists assistant_memory_items_updated_at on assistant_memory_items;
create trigger assistant_memory_items_updated_at
before update on assistant_memory_items
for each row execute procedure public.set_updated_at();

create table if not exists assistant_memory_rollups (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  profile_snapshot_id uuid not null references assistant_profile_snapshots(id) on delete cascade,
  rollup_kind         text not null check (rollup_kind in ('short', 'medium', 'long')),
  summary             text not null default '',
  source_count        integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create unique index if not exists assistant_memory_rollups_unique
  on assistant_memory_rollups (profile_snapshot_id, rollup_kind);

alter table assistant_memory_rollups enable row level security;

drop policy if exists "Select own assistant memory rollups" on assistant_memory_rollups;
drop policy if exists "Insert own assistant memory rollups" on assistant_memory_rollups;
drop policy if exists "Update own assistant memory rollups" on assistant_memory_rollups;
drop policy if exists "Delete own assistant memory rollups" on assistant_memory_rollups;

create policy "Select own assistant memory rollups"
  on assistant_memory_rollups for select
  using (auth.uid() = user_id);

create policy "Insert own assistant memory rollups"
  on assistant_memory_rollups for insert
  with check (auth.uid() = user_id);

create policy "Update own assistant memory rollups"
  on assistant_memory_rollups for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Delete own assistant memory rollups"
  on assistant_memory_rollups for delete
  using (auth.uid() = user_id);

drop trigger if exists assistant_memory_rollups_updated_at on assistant_memory_rollups;
create trigger assistant_memory_rollups_updated_at
before update on assistant_memory_rollups
for each row execute procedure public.set_updated_at();

-- ================================================================
-- DONE
-- ================================================================
