-- HealthBud: daily records, drift alerts, consents, contacts (RLS)

create extension if not exists "uuid-ossp";

-- -----------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- -----------------------------------------------------------------------------
-- Consents (biometric / per-signal)
-- -----------------------------------------------------------------------------
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  tongue_opt_in boolean default false,
  face_video_opt_in boolean default false,
  sclera_opt_in boolean default false,
  voice_opt_in boolean default false,
  store_raw_media boolean default false,
  raw_media_retention_days int default 0,
  updated_at timestamptz default now() not null
);

create unique index if not exists consents_user_id_uidx on public.consents (user_id);

alter table public.consents enable row level security;

create policy "consents_own" on public.consents
  for all using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Care contacts (doctor / family)
-- -----------------------------------------------------------------------------
create table if not exists public.care_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  email text not null,
  role text default 'caregiver',
  created_at timestamptz default now() not null
);

create index if not exists care_contacts_user_idx on public.care_contacts (user_id);

alter table public.care_contacts enable row level security;

create policy "care_contacts_own" on public.care_contacts
  for all using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Daily records (derived features JSON; no raw blobs by default)
-- -----------------------------------------------------------------------------
create table if not exists public.daily_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  record_date date not null,
  payload jsonb not null,
  created_at timestamptz default now() not null,
  unique (user_id, record_date)
);

create index if not exists daily_records_user_date on public.daily_records (user_id, record_date desc);

alter table public.daily_records enable row level security;

create policy "daily_records_own" on public.daily_records
  for all using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Baselines (optional materialized stats)
-- -----------------------------------------------------------------------------
create table if not exists public.baselines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  metric_key text not null,
  window_days int default 14,
  mean_val double precision,
  std_val double precision,
  updated_at timestamptz default now() not null,
  unique (user_id, metric_key)
);

alter table public.baselines enable row level security;

create policy "baselines_own" on public.baselines
  for all using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Alerts (drift notifications)
-- -----------------------------------------------------------------------------
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  triggered_at timestamptz default now() not null,
  metrics jsonb not null,
  pdf_storage_path text,
  email_sent boolean default false,
  summary text
);

create index if not exists alerts_user_idx on public.alerts (user_id, triggered_at desc);

alter table public.alerts enable row level security;

create policy "alerts_own" on public.alerts
  for all using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Optional raw media metadata (opt-in; bucket policies separate)
-- -----------------------------------------------------------------------------
create table if not exists public.raw_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,
  modality text not null,
  expires_at timestamptz,
  created_at timestamptz default now() not null
);

alter table public.raw_media enable row level security;

create policy "raw_media_own" on public.raw_media
  for all using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- New user profile trigger
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', 'User'));
  insert into public.consents (user_id)
  values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
