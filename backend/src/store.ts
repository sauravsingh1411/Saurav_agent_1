import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  defaultIcp,
  seedCampaigns,
  seedChannels,
  seedIntent,
  seedSellers,
} from "./seed-data.js";
import {
  INTENT_WEIGHTS,
  aggregateIntent,
  scoreIcpFit,
  scorePriority,
  scoreProbableSeller,
} from "./scoring.js";
import type {
  Campaign,
  Channel,
  ChannelRec,
  ChannelStatus,
  Icp,
  IntentEvent,
  LeadStage,
  Seller,
  StoreSnapshot,
} from "./types.js";

type Memory = {
  icp: Icp;
  sellers: Seller[];
  channels: Channel[];
  campaigns: Campaign[];
  intentEvents: IntentEvent[];
};

declare global {
  // eslint-disable-next-line no-var
  var __growthStore: Memory | undefined;
}

function freshMemory(): Memory {
  return {
    icp: { ...defaultIcp },
    sellers: structuredClone(seedSellers),
    channels: structuredClone(seedChannels),
    campaigns: structuredClone(seedCampaigns),
    intentEvents: structuredClone(seedIntent),
  };
}

function mem(): Memory {
  if (!globalThis.__growthStore) globalThis.__growthStore = freshMemory();
  return globalThis.__growthStore;
}

function supabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function dbMode(): "supabase" | "memory" {
  return supabase() ? "supabase" : "memory";
}

function recomputeSeller(s: Seller, icp: Icp, events: IntentEvent[]): Seller {
  const intentScore = aggregateIntent(
    events.filter((e) => e.sellerId === s.id).map((e) => ({ weight: e.weight, occurredAt: e.occurredAt })),
  );
  const next = {
    ...s,
    probableSellerScore: scoreProbableSeller(s),
    icpFitScore: scoreIcpFit(s, icp),
    intentScore,
  };
  next.priorityScore = scorePriority(next);
  return next;
}

export async function getSnapshot(): Promise<StoreSnapshot & { mode: string }> {
  const sb = supabase();
  if (!sb) {
    const m = mem();
    return { ...structuredClone(m), mode: "memory" };
  }
  // Prefer memory if supabase tables are empty / unavailable — soft fallback
  try {
    const [sellers, channels, campaigns, intent, icp] = await Promise.all([
      sb.from("sellers").select("*"),
      sb.from("channels").select("*"),
      sb.from("campaigns").select("*"),
      sb.from("intent_events").select("*"),
      sb.from("icp_profiles").select("*").limit(1),
    ]);
    if (sellers.error || !sellers.data?.length) {
      return { ...structuredClone(mem()), mode: "memory-fallback" };
    }
    return {
      mode: "supabase",
      icp: mapIcp(icp.data?.[0]) ?? defaultIcp,
      sellers: (sellers.data ?? []).map(mapSeller),
      channels: (channels.data ?? []).map(mapChannel),
      campaigns: (campaigns.data ?? []).map(mapCampaign),
      intentEvents: (intent.data ?? []).map(mapIntent),
    };
  } catch {
    return { ...structuredClone(mem()), mode: "memory-fallback" };
  }
}

export async function resetDemo(): Promise<StoreSnapshot & { mode: string }> {
  globalThis.__growthStore = freshMemory();
  const sb = supabase();
  if (sb) {
    // Best-effort sync seed into supabase when configured
    try {
      await sb.from("intent_events").delete().neq("id", "");
      await sb.from("campaigns").delete().neq("id", "");
      await sb.from("sellers").delete().neq("id", "");
      await sb.from("channels").delete().neq("id", "");
      await sb.from("icp_profiles").upsert(unmapIcp(defaultIcp));
      await sb.from("channels").upsert(seedChannels.map(unmapChannel));
      await sb.from("sellers").upsert(seedSellers.map(unmapSeller));
      await sb.from("campaigns").upsert(seedCampaigns.map(unmapCampaign));
      await sb.from("intent_events").upsert(seedIntent.map(unmapIntent));
    } catch {
      // keep memory
    }
  }
  return getSnapshot();
}

export async function upsertSeller(input: Partial<Seller> & { brandName: string }): Promise<Seller> {
  const m = mem();
  const id = input.id ?? `sel_${Date.now().toString(36)}`;
  const existing = m.sellers.find((s) => s.id === id);
  const merged: Seller = recomputeSeller(
    {
      id,
      brandName: input.brandName,
      contactName: input.contactName ?? existing?.contactName,
      contactRole: input.contactRole ?? existing?.contactRole,
      email: input.email ?? existing?.email,
      marketplace: input.marketplace ?? existing?.marketplace ?? "US",
      category: input.category ?? existing?.category ?? "Unknown",
      fulfillment: input.fulfillment ?? existing?.fulfillment ?? "unknown",
      estimatedMonthlyRevenueUsd:
        input.estimatedMonthlyRevenueUsd ?? existing?.estimatedMonthlyRevenueUsd ?? 0,
      sellerAgeMonths: input.sellerAgeMonths ?? existing?.sellerAgeMonths ?? 0,
      asinCount: input.asinCount ?? existing?.asinCount ?? 0,
      brandRegistry: input.brandRegistry ?? existing?.brandRegistry ?? false,
      growthMomPct: input.growthMomPct ?? existing?.growthMomPct ?? 0,
      reviewVelocity30d: input.reviewVelocity30d ?? existing?.reviewVelocity30d ?? 0,
      newAsins90d: input.newAsins90d ?? existing?.newAsins90d ?? 0,
      multiMarketplace: input.multiMarketplace ?? existing?.multiMarketplace ?? false,
      amazonStoreUrl: input.amazonStoreUrl ?? existing?.amazonStoreUrl,
      website: input.website ?? existing?.website,
      sources: input.sources ?? existing?.sources ?? ["manual"],
      probableSellerScore: 0,
      icpFitScore: 0,
      priorityScore: 0,
      intentScore: existing?.intentScore ?? 0,
      leadStage: input.leadStage ?? existing?.leadStage ?? "prospect",
      recommendedChannels: existing?.recommendedChannels ?? ["linkedin_outreach"],
      notes: input.notes ?? existing?.notes,
      demoSeed: input.demoSeed ?? existing?.demoSeed,
    },
    m.icp,
    m.intentEvents,
  );
  m.sellers = [merged, ...m.sellers.filter((s) => s.id !== id)];
  const sb = supabase();
  if (sb) await sb.from("sellers").upsert(unmapSeller(merged));
  return merged;
}

export async function improveSellerBase(): Promise<{
  dropped: string[];
  boosted: string[];
  message: string;
}> {
  const m = mem();
  const dropped: string[] = [];
  const boosted: string[] = [];
  m.sellers = m.sellers.map((s) => {
    const next = recomputeSeller(s, m.icp, m.intentEvents);
    if (next.probableSellerScore < 50 && next.leadStage !== "disqualified") {
      next.leadStage = "disqualified";
      dropped.push(next.brandName);
    } else if (next.priorityScore >= 70 && next.leadStage === "prospect") {
      next.leadStage = "reached";
      boosted.push(next.brandName);
    }
    return next;
  });
  return {
    dropped,
    boosted,
    message:
      "Self-improve pass: disqualified weak probable-sellers; promoted high-priority prospects to reached.",
  };
}

export async function addChannel(input: {
  id?: string;
  name: string;
  trendNote?: string;
  status?: ChannelStatus;
}): Promise<Channel> {
  const m = mem();
  const id = input.id ?? input.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const channel: Channel = {
    id,
    name: input.name,
    status: input.status ?? "suggested",
    trendNote: input.trendNote ?? "Newly added — needs experiment before push.",
    hitRate: 0,
    spendUsd: 0,
    leads: 0,
    recommendation: "explore",
  };
  m.channels = [channel, ...m.channels.filter((c) => c.id !== id)];
  const sb = supabase();
  if (sb) await sb.from("channels").upsert(unmapChannel(channel));
  return channel;
}

export async function setChannelRecommendation(
  id: string,
  recommendation: ChannelRec,
): Promise<Channel | null> {
  const m = mem();
  const ch = m.channels.find((c) => c.id === id);
  if (!ch) return null;
  ch.recommendation = recommendation;
  if (recommendation === "cut") ch.status = "paused";
  if (recommendation === "push") ch.status = "active";
  if (recommendation === "explore") ch.status = "suggested";
  const sb = supabase();
  if (sb) await sb.from("channels").upsert(unmapChannel(ch));
  return ch;
}

export async function designNextCampaign(): Promise<Campaign> {
  const m = mem();
  const winners = m.campaigns.filter((c) => c.hitTargets);
  const loserHooks = new Set(m.campaigns.filter((c) => !c.hitTargets && c.status === "decided").map((c) => c.painHook));
  const pushChannel =
    m.channels.find((c) => c.recommendation === "push") ?? m.channels[0];
  const pain =
    winners[0]?.painHook && !loserHooks.has("No bandwidth for daily Amazon ops")
      ? "No bandwidth for daily Amazon ops"
      : "Too few launches become winners";
  const campaign: Campaign = {
    id: `cmp_${Date.now().toString(36)}`,
    name: `Auto · ${pushChannel?.name ?? "channel"} · ${pain}`,
    persona: "owner_run_brand",
    channelId: pushChannel?.id ?? "linkedin_outreach",
    painHook: pain,
    offerCta: "See your 30-day product plan before anything changes",
    messageAngle: "Self-designed from succeed/fail playbook",
    hypothesis: `Scale patterns from ${winners.length} winning campaigns on ${pushChannel?.id}; avoid losing hooks.`,
    status: "proposed",
    targetCplUsd: 80,
    targetDemoRate: 0.15,
    targetPaidRate: 0.25,
    spendUsd: 0,
    impressions: 0,
    clicks: 0,
    leads: 0,
    demosBooked: 0,
    signups: 0,
    paidConversions: 0,
    activated7d: 0,
    hitTargets: false,
  };
  m.campaigns.unshift(campaign);
  const sb = supabase();
  if (sb) await sb.from("campaigns").upsert(unmapCampaign(campaign));
  return campaign;
}

export async function recordIntent(input: {
  sellerId: string;
  eventType: string;
  evidence: string;
  channelId?: string;
  source?: string;
}): Promise<{ event: IntentEvent; seller: Seller | null }> {
  const m = mem();
  const event: IntentEvent = {
    id: `int_${Date.now().toString(36)}`,
    sellerId: input.sellerId,
    eventType: input.eventType,
    weight: INTENT_WEIGHTS[input.eventType] ?? 10,
    evidence: input.evidence,
    channelId: input.channelId,
    source: input.source ?? "manual",
    occurredAt: new Date().toISOString(),
  };
  m.intentEvents.unshift(event);
  let seller = m.sellers.find((s) => s.id === input.sellerId) ?? null;
  if (seller) {
    if (seller.leadStage === "prospect") seller.leadStage = "reached";
    if (["pricing_page_view", "case_study_view", "website_return_visit"].includes(input.eventType)) {
      if (seller.leadStage === "reached") seller.leadStage = "engaged";
    }
    if (
      ["demo_cta_click", "booking_started", "booking_completed", "reply_to_outreach", "signup_started"].includes(
        input.eventType,
      )
    ) {
      seller.leadStage = "intent";
    }
    if (input.eventType === "signup_completed") seller.leadStage = "onboarding";
    seller = recomputeSeller(seller, m.icp, m.intentEvents);
    m.sellers = m.sellers.map((s) => (s.id === seller!.id ? seller! : s));
  }
  const sb = supabase();
  if (sb) {
    await sb.from("intent_events").upsert(unmapIntent(event));
    if (seller) await sb.from("sellers").upsert(unmapSeller(seller));
  }
  return { event, seller };
}

export async function advanceStage(
  sellerId: string,
  toStage: LeadStage,
  reason: string,
): Promise<Seller | null> {
  const m = mem();
  const seller = m.sellers.find((s) => s.id === sellerId);
  if (!seller) return null;
  seller.leadStage = toStage;
  seller.notes = [seller.notes, `→${toStage}: ${reason}`].filter(Boolean).join(" | ");
  const next = recomputeSeller(seller, m.icp, m.intentEvents);
  m.sellers = m.sellers.map((s) => (s.id === sellerId ? next : s));
  const sb = supabase();
  if (sb) await sb.from("sellers").upsert(unmapSeller(next));
  return next;
}

export function funnelStats(sellers: Seller[]) {
  const stages: LeadStage[] = [
    "prospect",
    "reached",
    "engaged",
    "intent",
    "onboarding",
    "activated",
    "paying",
  ];
  const counts = Object.fromEntries(stages.map((s) => [s, 0])) as Record<LeadStage, number>;
  for (const s of sellers) {
    if (s.leadStage in counts) counts[s.leadStage as LeadStage] += 1;
  }
  // cumulative for funnel viz
  const order = stages;
  const cumulative = order.map((stage, idx) => {
    const n = order.slice(idx).reduce((sum, st) => sum + counts[st], 0);
    return { stage, count: counts[stage], cumulative: n };
  });
  return { counts, cumulative };
}

// --- mappers ---
function mapSeller(r: Record<string, unknown>): Seller {
  return {
    id: String(r.id),
    brandName: String(r.brand_name),
    contactName: r.contact_name ? String(r.contact_name) : undefined,
    contactRole: r.contact_role ? String(r.contact_role) : undefined,
    email: r.email ? String(r.email) : undefined,
    marketplace: String(r.marketplace ?? "US"),
    category: String(r.category ?? "Unknown"),
    fulfillment: String(r.fulfillment ?? "unknown"),
    estimatedMonthlyRevenueUsd: Number(r.estimated_monthly_revenue_usd ?? 0),
    sellerAgeMonths: Number(r.seller_age_months ?? 0),
    asinCount: Number(r.asin_count ?? 0),
    brandRegistry: Boolean(r.brand_registry),
    growthMomPct: Number(r.growth_mom_pct ?? 0),
    reviewVelocity30d: Number(r.review_velocity_30d ?? 0),
    newAsins90d: Number(r.new_asins_90d ?? 0),
    multiMarketplace: Boolean(r.multi_marketplace),
    amazonStoreUrl: r.amazon_store_url ? String(r.amazon_store_url) : undefined,
    website: r.website ? String(r.website) : undefined,
    sources: (r.sources as string[]) ?? [],
    probableSellerScore: Number(r.probable_seller_score ?? 0),
    icpFitScore: Number(r.icp_fit_score ?? 0),
    priorityScore: Number(r.priority_score ?? 0),
    intentScore: Number(r.intent_score ?? 0),
    leadStage: (r.lead_stage as LeadStage) ?? "prospect",
    recommendedChannels: (r.recommended_channels as string[]) ?? [],
    notes: r.notes ? String(r.notes) : undefined,
    demoSeed: Boolean(r.demo_seed),
  };
}
function unmapSeller(s: Seller) {
  return {
    id: s.id,
    brand_name: s.brandName,
    contact_name: s.contactName ?? null,
    contact_role: s.contactRole ?? null,
    email: s.email ?? null,
    marketplace: s.marketplace,
    category: s.category,
    fulfillment: s.fulfillment,
    estimated_monthly_revenue_usd: s.estimatedMonthlyRevenueUsd,
    seller_age_months: s.sellerAgeMonths,
    asin_count: s.asinCount,
    brand_registry: s.brandRegistry,
    growth_mom_pct: s.growthMomPct,
    review_velocity_30d: s.reviewVelocity30d,
    new_asins_90d: s.newAsins90d,
    multi_marketplace: s.multiMarketplace,
    amazon_store_url: s.amazonStoreUrl ?? null,
    website: s.website ?? null,
    sources: s.sources,
    probable_seller_score: s.probableSellerScore,
    icp_fit_score: s.icpFitScore,
    priority_score: s.priorityScore,
    intent_score: s.intentScore,
    lead_stage: s.leadStage,
    recommended_channels: s.recommendedChannels,
    notes: s.notes ?? null,
    demo_seed: s.demoSeed ?? false,
  };
}
function mapChannel(r: Record<string, unknown>): Channel {
  return {
    id: String(r.id),
    name: String(r.name),
    status: r.status as ChannelStatus,
    trendNote: String(r.trend_note ?? ""),
    hitRate: Number(r.hit_rate ?? 0),
    spendUsd: Number(r.spend_usd ?? 0),
    leads: Number(r.leads ?? 0),
    recommendation: r.recommendation as ChannelRec,
  };
}
function unmapChannel(c: Channel) {
  return {
    id: c.id,
    name: c.name,
    status: c.status,
    trend_note: c.trendNote,
    hit_rate: c.hitRate,
    spend_usd: c.spendUsd,
    leads: c.leads,
    recommendation: c.recommendation,
  };
}
function mapCampaign(r: Record<string, unknown>): Campaign {
  return {
    id: String(r.id),
    name: String(r.name),
    persona: String(r.persona),
    channelId: String(r.channel_id),
    painHook: String(r.pain_hook),
    offerCta: String(r.offer_cta),
    messageAngle: String(r.message_angle),
    hypothesis: String(r.hypothesis),
    status: String(r.status),
    decision: r.decision ? String(r.decision) : undefined,
    targetCplUsd: Number(r.target_cpl_usd ?? 80),
    targetDemoRate: Number(r.target_demo_rate ?? 0.15),
    targetPaidRate: Number(r.target_paid_rate ?? 0.25),
    spendUsd: Number(r.spend_usd ?? 0),
    impressions: Number(r.impressions ?? 0),
    clicks: Number(r.clicks ?? 0),
    leads: Number(r.leads ?? 0),
    demosBooked: Number(r.demos_booked ?? 0),
    signups: Number(r.signups ?? 0),
    paidConversions: Number(r.paid_conversions ?? 0),
    activated7d: Number(r.activated_7d ?? 0),
    cplUsd: r.cpl_usd != null ? Number(r.cpl_usd) : undefined,
    demoRate: r.demo_rate != null ? Number(r.demo_rate) : undefined,
    paidRate: r.paid_rate != null ? Number(r.paid_rate) : undefined,
    hitTargets: Boolean(r.hit_targets),
    failReason: r.fail_reason ? String(r.fail_reason) : undefined,
  };
}
function unmapCampaign(c: Campaign) {
  return {
    id: c.id,
    name: c.name,
    persona: c.persona,
    channel_id: c.channelId,
    pain_hook: c.painHook,
    offer_cta: c.offerCta,
    message_angle: c.messageAngle,
    hypothesis: c.hypothesis,
    status: c.status,
    decision: c.decision ?? null,
    target_cpl_usd: c.targetCplUsd,
    target_demo_rate: c.targetDemoRate,
    target_paid_rate: c.targetPaidRate,
    spend_usd: c.spendUsd,
    impressions: c.impressions,
    clicks: c.clicks,
    leads: c.leads,
    demos_booked: c.demosBooked,
    signups: c.signups,
    paid_conversions: c.paidConversions,
    activated_7d: c.activated7d,
    cpl_usd: c.cplUsd ?? null,
    demo_rate: c.demoRate ?? null,
    paid_rate: c.paidRate ?? null,
    hit_targets: c.hitTargets,
    fail_reason: c.failReason ?? null,
  };
}
function mapIntent(r: Record<string, unknown>): IntentEvent {
  return {
    id: String(r.id),
    sellerId: String(r.seller_id),
    eventType: String(r.event_type),
    weight: Number(r.weight ?? 0),
    evidence: String(r.evidence ?? ""),
    channelId: r.channel_id ? String(r.channel_id) : undefined,
    source: String(r.source ?? "manual"),
    occurredAt: String(r.occurred_at ?? new Date().toISOString()),
  };
}
function unmapIntent(e: IntentEvent) {
  return {
    id: e.id,
    seller_id: e.sellerId,
    event_type: e.eventType,
    weight: e.weight,
    evidence: e.evidence,
    channel_id: e.channelId ?? null,
    source: e.source,
    occurred_at: e.occurredAt,
  };
}
function mapIcp(r?: Record<string, unknown> | null): Icp | null {
  if (!r) return null;
  return {
    id: String(r.id),
    name: String(r.name),
    marketplaces: (r.marketplaces as string[]) ?? ["US"],
    categories: (r.categories as string[]) ?? [],
    fulfillment: (r.fulfillment as string[]) ?? ["FBA"],
    monthlyRevenueMinUsd: Number(r.monthly_revenue_min_usd ?? 0),
    monthlyRevenueMaxUsd: Number(r.monthly_revenue_max_usd ?? 0),
    sellerAgeMonthsMin: Number(r.seller_age_months_min ?? 0),
    sellerAgeMonthsMax: Number(r.seller_age_months_max ?? 0),
    growthMomMinPct: Number(r.growth_mom_min_pct ?? 0),
    requireBrandRegistry: Boolean(r.require_brand_registry),
    notes: String(r.notes ?? ""),
  };
}
function unmapIcp(i: Icp) {
  return {
    id: i.id,
    name: i.name,
    marketplaces: i.marketplaces,
    categories: i.categories,
    fulfillment: i.fulfillment,
    monthly_revenue_min_usd: i.monthlyRevenueMinUsd,
    monthly_revenue_max_usd: i.monthlyRevenueMaxUsd,
    seller_age_months_min: i.sellerAgeMonthsMin,
    seller_age_months_max: i.sellerAgeMonthsMax,
    growth_mom_min_pct: i.growthMomMinPct,
    require_brand_registry: i.requireBrandRegistry,
    notes: i.notes,
  };
}
