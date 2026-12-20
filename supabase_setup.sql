-- Run this ONCE in your Supabase SQL Editor to enable live cross-device sync
-- for all Admin panel changes (Sections & Layout, Page Content, Projects, NALAM,
-- Team, News, Locations, Users, Audit Logs, Enquiries, Donations).

create table if not exists public.site_collections (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Keep Row Level Security enabled so direct anon browser access is blocked.
-- The Vercel serverless API (/api/content/[key]) uses your server-side
-- SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY.
alter table public.site_collections enable row level security;
