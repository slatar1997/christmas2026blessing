-- Christmas & Happy New Year 2027 — Initial Schema (Workflow 3)
-- Separate Supabase project from Loy Krathong. Server-only writes via Next.js API.

create extension if not exists pgcrypto;

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  location_id text not null,
  anchor_index integer not null check (anchor_index >= 0 and anchor_index < 32),
  ornament_type text not null,
  sender_name text,
  message text not null check (char_length(message) between 1 and 140),
  is_public boolean not null default true,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

create index if not exists wishes_location_created_idx
  on public.wishes (location_id, created_at desc);

create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  share_token text not null unique,
  paper_style text not null default 'cream',
  envelope_style text not null default 'cranberry',
  sender_name text,
  recipient_name text,
  message text not null check (char_length(message) between 1 and 1200),
  photo_path text,
  visibility text not null check (visibility in ('link', 'public', 'gift_only')),
  created_at timestamptz not null default now()
);

create table if not exists public.globes (
  id uuid primary key default gen_random_uuid(),
  share_token text not null unique,
  base_style text not null default 'bronze',
  objects_json jsonb not null default '[]'::jsonb,
  message text,
  visibility text not null check (visibility in ('link', 'gift_only')),
  created_at timestamptz not null default now()
);

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  share_token text not null unique,
  location_id text not null default 'bangkok',
  box_shape text not null default 'square',
  paper_color text not null default 'cranberry',
  ribbon_color text not null default 'gold',
  sky_name text,
  wish_text text,
  photo_path text,
  song_url text,
  letter_id uuid references public.letters(id) on delete set null,
  globe_id uuid references public.globes(id) on delete set null,
  open_day date check (open_day is null or open_day <= date '2027-01-01'),
  created_at timestamptz not null default now()
);

alter table public.wishes enable row level security;
alter table public.letters enable row level security;
alter table public.globes enable row level security;
alter table public.gifts enable row level security;

-- Public read only for published wishes & public letters; private/link items served through Next.js API
create policy "public_read_wishes"
  on public.wishes for select
  using (is_public = true);

create policy "public_read_public_letters"
  on public.letters for select
  using (visibility = 'public');
