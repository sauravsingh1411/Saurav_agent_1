-- Demo policies so the publishable/anon key can read+write Growth OS tables.
-- Tighten these before production.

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
