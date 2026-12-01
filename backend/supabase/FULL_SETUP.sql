-- Paste this entire file into Supabase → SQL Editor → Run
-- Project: sembcflndessnmzpqboz

\i is not supported in the dashboard, so both migrations are inlined below.

-- ===== 001_init.sql =====
create extension if not exists "pgcrypto";

create table if not exists icp_profiles (
  id text primary key,
  name text not null,
  marketplaces text[] not null default '{US}',
  categories text[] not null default '{}',
  fulfillment text[] not null default '{FBA}',
  monthly_revenue_min_usd numeric not null default 15000,
  monthly_revenue_max_usd numeric not null default 500000,
  seller_age_months_min int not null default 6,
  seller_age_months_max int not null default 60,
  growth_mom_min_pct numeric not null default 5,
  require_brand_registry boolean not null default false,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists sellers (
  id text primary key,
  brand_name text not null,
  contact_name text,
  contact_role text,
  email text,
  linkedin_url text,
  website text,
  amazon_store_url text,
  marketplace text not null default 'US',
  category text not null default 'Unknown',
  fulfillment text not null default 'unknown',
  estimated_monthly_revenue_usd numeric not null default 0,
  seller_age_months int not null default 0,
  asin_count int not null default 0,
  brand_registry boolean not null default false,
  growth_mom_pct numeric not null default 0,
  review_velocity_30d numeric not null default 0,
  new_asins_90d int not null default 0,
  multi_marketplace boolean not null default false,
  sources text[] not null default '{manual}',
  probable_seller_score numeric not null default 0,
  icp_fit_score numeric not null default 0,
  priority_score numeric not null default 0,
  intent_score numeric not null default 0,
  lead_stage text not null default 'prospect',
  recommended_channels text[] not null default '{}',
  notes text,
  demo_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists channels (
  id text primary key,
  name text not null,
  status text not null default 'active',
  trend_note text not null default '',
  hit_rate numeric not null default 0,
  spend_usd numeric not null default 0,
  leads int not null default 0,
  recommendation text not null default 'hold',
  created_at timestamptz not null default now()
);

create table if not exists campaigns (
  id text primary key,
  name text not null,
  persona text not null,
  channel_id text not null references channels(id),
  pain_hook text not null,
  offer_cta text not null,
  message_angle text not null,
  hypothesis text not null,
  status text not null default 'proposed',
  decision text,
  target_cpl_usd numeric not null default 80,
  target_demo_rate numeric not null default 0.15,
  target_paid_rate numeric not null default 0.25,
  spend_usd numeric not null default 0,
  impressions int not null default 0,
  clicks int not null default 0,
  leads int not null default 0,
  demos_booked int not null default 0,
  signups int not null default 0,
  paid_conversions int not null default 0,
  activated_7d int not null default 0,
  cpl_usd numeric,
  demo_rate numeric,
  paid_rate numeric,
  hit_targets boolean not null default false,
  fail_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists intent_events (
  id text primary key,
  seller_id text not null references sellers(id) on delete cascade,
  event_type text not null,
  weight numeric not null,
  evidence text not null,
  channel_id text,
  source text not null default 'manual',
  occurred_at timestamptz not null default now()
);

create table if not exists funnel_events (
  id text primary key,
  seller_id text not null references sellers(id) on delete cascade,
  from_stage text,
  to_stage text not null,
  reason text not null,
  occurred_at timestamptz not null default now()
);

create index if not exists sellers_priority_idx on sellers (priority_score desc);
create index if not exists intent_seller_idx on intent_events (seller_id, occurred_at desc);
create index if not exists campaigns_channel_idx on campaigns (channel_id);

-- ===== 002_demo_rls.sql =====
alter table icp_profiles enable row level security;
alter table sellers enable row level security;
alter table channels enable row level security;
alter table campaigns enable row level security;
alter table intent_events enable row level security;
alter table funnel_events enable row level security;

drop policy if exists "demo_icp_all" on icp_profiles;
drop policy if exists "demo_sellers_all" on sellers;
drop policy if exists "demo_channels_all" on channels;
drop policy if exists "demo_campaigns_all" on campaigns;
drop policy if exists "demo_intent_all" on intent_events;
drop policy if exists "demo_funnel_all" on funnel_events;

create policy "demo_icp_all" on icp_profiles for all using (true) with check (true);
create policy "demo_sellers_all" on sellers for all using (true) with check (true);
create policy "demo_channels_all" on channels for all using (true) with check (true);
create policy "demo_campaigns_all" on campaigns for all using (true) with check (true);
create policy "demo_intent_all" on intent_events for all using (true) with check (true);
create policy "demo_funnel_all" on funnel_events for all using (true) with check (true);
