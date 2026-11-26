-- Muselet Reference Supabase Schema (PostgreSQL + RLS + Storage)
-- Run in Supabase -> SQL Editor

create extension if not exists "uuid-ossp";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  avatar_url text,
  banner_url text,
  tagline text,
  social_links jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.drafts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text default 'Untitled',
  content text default '',
  content_type text check (content_type in ('poem','story','quote','note')) default 'poem',
  folder_id uuid,
  word_count int default 0,
  status text check (status in ('draft','archived')) default 'draft',
  formatting jsonb default '{"fontFamily": "Lora", "fontSize": 18, "fontWeight": 400, "textColor": "#1F1B16", "backgroundColor": "#FAF7F2", "textAlign": "left", "lineHeight": 1.8, "letterSpacing": 0}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.drafts
  add column if not exists formatting jsonb default '{"fontFamily": "Lora", "fontSize": 18, "fontWeight": 400, "textColor": "#1F1B16", "backgroundColor": "#FAF7F2", "textAlign": "left", "lineHeight": 1.8, "letterSpacing": 0}'::jsonb;

create table if not exists public.draft_versions (
  id uuid primary key default uuid_generate_v4(),
  draft_id uuid not null references public.drafts(id) on delete cascade,
  content text not null,
  title text,
  saved_at timestamptz default now()
);

create table if not exists public.folders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

create table if not exists public.published_works (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  slug text unique not null,
  title text not null,
  content text not null,
  content_type text check (content_type in ('poem','story','quote')) default 'poem',
  theme jsonb,
  ambient_audio text,
  visibility text check (visibility in ('public','unlisted','private')) default 'public',
  draft_id uuid references public.drafts(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.collections (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  cover_url text,
  visibility text check (visibility in ('public','private')) default 'public',
  created_at timestamptz default now()
);

create table if not exists public.collection_items (
  id uuid primary key default uuid_generate_v4(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  work_id uuid not null references public.published_works(id) on delete cascade,
  contributor_id uuid references public.profiles(id),
  order_index int default 0,
  added_at timestamptz default now(),
  unique(collection_id, work_id)
);

create table if not exists public.inspiration_saves (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  title text,
  content jsonb not null,
  source_input text,
  created_at timestamptz default now()
);

create table if not exists public.carousel_designs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  draft_id uuid references public.drafts(id) on delete set null,
  slides jsonb not null,
  settings jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.templates (
  id uuid primary key default uuid_generate_v4(),
  creator_id uuid references public.profiles(id) on delete set null,
  name text not null,
  description text,
  category text not null,
  preview_url text,
  config jsonb not null,
  is_public boolean default false,
  likes_count int default 0,
  uses_count int default 0,
  created_at timestamptz default now()
);

create table if not exists public.template_likes (
  user_id uuid references public.profiles(id) on delete cascade,
  template_id uuid references public.templates(id) on delete cascade,
  primary key (user_id, template_id)
);

create table if not exists public.page_views (
  id uuid primary key default uuid_generate_v4(),
  work_id uuid not null references public.published_works(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null,
  user_agent text,
  referrer text,
  viewed_at timestamptz default now()
);

create table if not exists public.line_highlights (
  id uuid primary key default uuid_generate_v4(),
  work_id uuid not null references public.published_works(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null,
  line_text text not null,
  created_at timestamptz default now()
);

create table if not exists public.quote_shares (
  id uuid primary key default uuid_generate_v4(),
  work_id uuid not null references public.published_works(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null,
  quote_text text not null,
  created_at timestamptz default now()
);

create index if not exists idx_drafts_user_id on public.drafts(user_id);
create index if not exists idx_published_works_slug on public.published_works(slug);
create index if not exists idx_page_views_work_id on public.page_views(work_id);

-- Templates & Template Likes RLS
alter table public.templates enable row level security;
alter table public.template_likes enable row level security;

drop policy if exists "Public and own templates are readable" on public.templates;
create policy "Public and own templates are readable"
  on public.templates for select
  using (is_public = true or auth.uid() = creator_id);

drop policy if exists "Users can insert own templates" on public.templates;
create policy "Users can insert own templates"
  on public.templates for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "Users can update own templates or public usage counts" on public.templates;
create policy "Users can update own templates or public usage counts"
  on public.templates for update
  to authenticated
  using (auth.uid() = creator_id or is_public = true)
  with check (auth.uid() = creator_id or is_public = true);

drop policy if exists "Users can delete own templates" on public.templates;
create policy "Users can delete own templates"
  on public.templates for delete
  to authenticated
  using (auth.uid() = creator_id);

drop policy if exists "Template likes are readable" on public.template_likes;
create policy "Template likes are readable"
  on public.template_likes for select
  using (true);

drop policy if exists "Users can toggle own template likes" on public.template_likes;
create policy "Users can toggle own template likes"
  on public.template_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove own template likes" on public.template_likes;
create policy "Users can remove own template likes"
  on public.template_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- Supabase Storage Buckets & RLS Policies for carousel-assets & template-previews
insert into storage.buckets (id, name, public)
values
  ('carousel-assets', 'carousel-assets', true),
  ('template-previews', 'template-previews', true)
on conflict (id) do update set public = true;

drop policy if exists "Carousel assets are publicly readable" on storage.objects;
create policy "Carousel assets are publicly readable"
  on storage.objects for select
  using (bucket_id in ('carousel-assets', 'template-previews'));

drop policy if exists "Authenticated users can upload carousel and preview assets to own folder" on storage.objects;
create policy "Authenticated users can upload carousel and preview assets to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('carousel-assets', 'template-previews')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can update own carousel and preview assets" on storage.objects;
create policy "Authenticated users can update own carousel and preview assets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('carousel-assets', 'template-previews')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can delete own carousel and preview assets" on storage.objects;
create policy "Authenticated users can delete own carousel and preview assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('carousel-assets', 'template-previews')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
