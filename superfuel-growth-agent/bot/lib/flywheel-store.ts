import type { HostKvApi, JsonValue } from "@grok/agent-sdk";
import {
  INTENT_WEIGHTS,
  aggregateIntentScore,
  defaultIcp,
  nextActionForIntent,
  recommendChannelsForProspect,
  scoreIcpFit,
  scorePriority,
  scoreProbableSeller,
} from "./flywheel-engine.js";
import type {
  DataSource,
  IcpProfile,
  IntentEvent,
  IntentSignalType,
  LeadStage,
  SellerProspect,
} from "./flywheel-types.js";
import type { Channel } from "./types.js";

const ICP_KEY = "growth:icp";
const PROSPECT_INDEX = "growth:prospects:index";
const INTENT_INDEX = "growth:intent:index";
const prospectKey = (id: string) => `growth:prospects:${id}`;
const intentKey = (id: string) => `growth:intent:${id}`;

function asObject<T>(value: JsonValue | undefined): T | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as unknown as T;
}

function asStringArray(value: JsonValue | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export async function getIcp(kv: HostKvApi): Promise<IcpProfile> {
  return asObject<IcpProfile>(await kv.get(ICP_KEY)) ?? defaultIcp();
}

export async function saveIcp(kv: HostKvApi, icp: IcpProfile): Promise<IcpProfile> {
  await kv.put(ICP_KEY, icp as unknown as JsonValue);
  return icp;
}

export async function listProspectIds(kv: HostKvApi): Promise<string[]> {
  return asStringArray(await kv.get(PROSPECT_INDEX));
}

export async function getProspect(
  kv: HostKvApi,
  id: string,
): Promise<SellerProspect | null> {
  return asObject<SellerProspect>(await kv.get(prospectKey(id)));
}

export async function listProspects(kv: HostKvApi): Promise<SellerProspect[]> {
  const ids = await listProspectIds(kv);
  const out: SellerProspect[] = [];
  for (const id of ids) {
    const p = await getProspect(kv, id);
    if (p) out.push(p);
  }
  return out.sort((a, b) => b.priorityScore - a.priorityScore);
}

export async function saveProspect(
  kv: HostKvApi,
  prospect: SellerProspect,
): Promise<SellerProspect> {
  const ids = await listProspectIds(kv);
  if (!ids.includes(prospect.id)) {
    ids.unshift(prospect.id);
    await kv.put(PROSPECT_INDEX, ids);
  }
  await kv.put(prospectKey(prospect.id), prospect as unknown as JsonValue);
  return prospect;
}

export function newProspectId(): string {
  return `sel_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function newIntentId(): string {
  return `int_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function listIntentIds(kv: HostKvApi): Promise<string[]> {
  return asStringArray(await kv.get(INTENT_INDEX));
}

export async function saveIntentEvent(
  kv: HostKvApi,
  event: IntentEvent,
): Promise<IntentEvent> {
  const ids = await listIntentIds(kv);
  if (!ids.includes(event.id)) {
    ids.unshift(event.id);
    await kv.put(INTENT_INDEX, ids.slice(0, 5000));
  }
  await kv.put(intentKey(event.id), event as unknown as JsonValue);
  return event;
}

export async function listIntentEventsForProspect(
  kv: HostKvApi,
  prospectId: string,
): Promise<IntentEvent[]> {
  const ids = await listIntentIds(kv);
  const out: IntentEvent[] = [];
  for (const id of ids) {
    const e = asObject<IntentEvent>(await kv.get(intentKey(id)));
    if (e && e.prospectId === prospectId) out.push(e);
  }
  return out.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

export async function rescoreProspect(
  kv: HostKvApi,
  prospect: SellerProspect,
  playbookHitRates?: Partial<Record<Channel, number>>,
): Promise<SellerProspect> {
  const icp = await getIcp(kv);
  const events = await listIntentEventsForProspect(kv, prospect.id);
  const probableSellerScore = scoreProbableSeller(prospect);
  const icpFitScore = scoreIcpFit(prospect, icp);
  const intentScore = aggregateIntentScore(events);
  const priorityScore = scorePriority(
    probableSellerScore,
    icpFitScore,
    intentScore,
    prospect.growthMomPct,
    prospect.newAsins90d,
  );
  const recommendedChannels = recommendChannelsForProspect(
    {
      leadStage: prospect.leadStage,
      intentScore,
      multiMarketplace: prospect.multiMarketplace,
      asinCount: prospect.asinCount,
    },
    playbookHitRates,
  ).map((c) => c.channel);

  const updated: SellerProspect = {
    ...prospect,
    updatedAt: new Date().toISOString(),
    probableSellerScore,
    icpFitScore,
    intentScore,
    priorityScore,
    recommendedChannels,
    lastIntentAt: events[0]?.occurredAt ?? prospect.lastIntentAt,
  };
  return saveProspect(kv, updated);
}

export type ProspectInput = {
  brandName: string;
  contactName?: string;
  contactRole?: string;
  email?: string;
  linkedinUrl?: string;
  website?: string;
  amazonStoreUrl?: string;
  marketplace?: string;
  category?: string;
  fulfillment?: SellerProspect["fulfillment"];
  estimatedMonthlyRevenueUsd?: number;
  sellerAgeMonths?: number;
  asinCount?: number;
  brandRegistry?: boolean;
  growthMomPct?: number;
  reviewVelocity30d?: number;
  newAsins90d?: number;
  multiMarketplace?: boolean;
  sources?: DataSource[];
  leadStage?: LeadStage;
  notes?: string;
  demoSeed?: boolean;
};

export async function upsertScoredProspect(
  kv: HostKvApi,
  input: ProspectInput,
  id?: string,
): Promise<SellerProspect> {
  const now = new Date().toISOString();
  const existing = id ? await getProspect(kv, id) : null;
  const base: SellerProspect = {
    id: existing?.id ?? id ?? newProspectId(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    brandName: input.brandName,
    contactName: input.contactName,
    contactRole: input.contactRole,
    email: input.email,
    linkedinUrl: input.linkedinUrl,
    website: input.website,
    amazonStoreUrl: input.amazonStoreUrl,
    marketplace: input.marketplace ?? "US",
    category: input.category ?? "Unknown",
    fulfillment: input.fulfillment ?? "unknown",
    estimatedMonthlyRevenueUsd: input.estimatedMonthlyRevenueUsd ?? 0,
    sellerAgeMonths: input.sellerAgeMonths ?? 0,
    asinCount: input.asinCount ?? 0,
    brandRegistry: input.brandRegistry ?? false,
    growthMomPct: input.growthMomPct ?? 0,
    reviewVelocity30d: input.reviewVelocity30d ?? 0,
    newAsins90d: input.newAsins90d ?? 0,
    multiMarketplace: input.multiMarketplace ?? false,
    sources: input.sources ?? ["manual"],
    probableSellerScore: 0,
    icpFitScore: 0,
    priorityScore: 0,
    leadStage: input.leadStage ?? existing?.leadStage ?? "prospect",
    intentScore: existing?.intentScore ?? 0,
    lastIntentAt: existing?.lastIntentAt,
    recommendedChannels: existing?.recommendedChannels ?? [],
    notes: input.notes,
    demoSeed: input.demoSeed ?? existing?.demoSeed,
  };
  await saveProspect(kv, base);
  return rescoreProspect(kv, base);
}

export async function seedSellerBaseIfEmpty(kv: HostKvApi): Promise<{
  seeded: boolean;
  count: number;
}> {
  const existing = await listProspectIds(kv);
  if (existing.length > 0) return { seeded: false, count: existing.length };

  await saveIcp(kv, defaultIcp());

  const demos: ProspectInput[] = [
    {
      brandName: "Northline Home Trays",
      contactName: "Akshay",
      contactRole: "Founder",
      email: "akshay@northline.example",
      amazonStoreUrl: "https://amazon.com/stores/northline",
      website: "https://northline.example",
      marketplace: "US",
      category: "Home",
      fulfillment: "FBA",
      estimatedMonthlyRevenueUsd: 45000,
      sellerAgeMonths: 28,
      asinCount: 18,
      brandRegistry: true,
      growthMomPct: 18,
      reviewVelocity30d: 40,
      newAsins90d: 3,
      multiMarketplace: false,
      sources: ["demo_seed", "amazon_public"],
      demoSeed: true,
      notes: "Strong ICP — growing Home brand, owner-operated.",
    },
    {
      brandName: "BibleCover Co",
      contactName: "Maria",
      contactRole: "Owner",
      amazonStoreUrl: "https://amazon.com/stores/biblecover",
      marketplace: "US",
      category: "Office",
      fulfillment: "FBA",
      estimatedMonthlyRevenueUsd: 22000,
      sellerAgeMonths: 14,
      asinCount: 9,
      brandRegistry: true,
      growthMomPct: 35,
      reviewVelocity30d: 25,
      newAsins90d: 5,
      sources: ["demo_seed", "seller_database"],
      demoSeed: true,
    },
    {
      brandName: "Weekend Hobby Crafts",
      contactName: "Sam",
      contactRole: "Seller",
      marketplace: "US",
      category: "Crafts",
      fulfillment: "FBM",
      estimatedMonthlyRevenueUsd: 800,
      sellerAgeMonths: 3,
      asinCount: 2,
      brandRegistry: false,
      growthMomPct: -5,
      reviewVelocity30d: 1,
      newAsins90d: 1,
      sources: ["demo_seed", "linkedin"],
      demoSeed: true,
      notes: "Likely hobbyist — should rank low / disqualify from outbound.",
    },
    {
      brandName: "Drinkware Labs",
      contactName: "Saeed",
      contactRole: "Founder",
      website: "https://drinkwarelabs.example",
      amazonStoreUrl: "https://amazon.com/stores/drinkwarelabs",
      marketplace: "US",
      category: "Kitchen",
      fulfillment: "FBA",
      estimatedMonthlyRevenueUsd: 90000,
      sellerAgeMonths: 36,
      asinCount: 24,
      brandRegistry: true,
      growthMomPct: 8,
      reviewVelocity30d: 60,
      newAsins90d: 2,
      multiMarketplace: true,
      sources: ["demo_seed", "partner"],
      demoSeed: true,
    },
    {
      brandName: "Generic Dropship Hub",
      contactRole: "Manager",
      marketplace: "US",
      category: "Mixed",
      fulfillment: "FBA",
      estimatedMonthlyRevenueUsd: 12000,
      sellerAgeMonths: 8,
      asinCount: 120,
      brandRegistry: false,
      growthMomPct: 2,
      reviewVelocity30d: 5,
      newAsins90d: 40,
      sources: ["demo_seed"],
      demoSeed: true,
      notes: "High ASIN count without brand registry — weaker fit for Superfuel owner-brand motion.",
    },
  ];

  for (const d of demos) {
    await upsertScoredProspect(kv, d);
  }
  return { seeded: true, count: demos.length };
}

export function stageCounts(prospects: SellerProspect[]): {
  baseSize: number;
  reached: number;
  engaged: number;
  intent: number;
  onboarding: number;
  activated: number;
  paying: number;
} {
  const counts = {
    baseSize: prospects.length,
    reached: 0,
    engaged: 0,
    intent: 0,
    onboarding: 0,
    activated: 0,
    paying: 0,
  };
  for (const p of prospects) {
    if (["reached", "engaged", "intent", "onboarding", "activated", "paying"].includes(p.leadStage)) {
      counts.reached += 1;
    }
    if (["engaged", "intent", "onboarding", "activated", "paying"].includes(p.leadStage)) {
      counts.engaged += 1;
    }
    if (["intent", "onboarding", "activated", "paying"].includes(p.leadStage)) {
      counts.intent += 1;
    }
    if (["onboarding", "activated", "paying"].includes(p.leadStage)) {
      counts.onboarding += 1;
    }
    if (["activated", "paying"].includes(p.leadStage)) {
      counts.activated += 1;
    }
    if (p.leadStage === "paying") counts.paying += 1;
  }
  return counts;
}

export async function recordIntentAndUpdate(
  kv: HostKvApi,
  args: {
    prospectId: string;
    type: IntentSignalType;
    evidence: string;
    source?: DataSource;
    channel?: Channel;
    occurredAt?: string;
  },
): Promise<{ event: IntentEvent; prospect: SellerProspect; nextAction: string }> {
  const prospect = await getProspect(kv, args.prospectId);
  if (!prospect) {
    throw new Error(`Unknown prospectId: ${args.prospectId}`);
  }

  const event: IntentEvent = {
    id: newIntentId(),
    prospectId: args.prospectId,
    type: args.type,
    weight: INTENT_WEIGHTS[args.type],
    occurredAt: args.occurredAt ?? new Date().toISOString(),
    channel: args.channel,
    evidence: args.evidence,
    source: args.source ?? "manual",
  };
  await saveIntentEvent(kv, event);

  let leadStage = prospect.leadStage;
  if (leadStage === "prospect") leadStage = "reached";
  if (["pricing_page_view", "case_study_view", "website_return_visit"].includes(args.type)) {
    if (leadStage === "reached") leadStage = "engaged";
  }
  if (
    [
      "demo_cta_click",
      "booking_started",
      "booking_completed",
      "reply_to_outreach",
      "signup_started",
      "competitor_compare",
    ].includes(args.type)
  ) {
    leadStage = "intent";
  }
  if (args.type === "signup_completed") leadStage = "onboarding";

  const withStage = { ...prospect, leadStage };
  await saveProspect(kv, withStage);
  const updated = await rescoreProspect(kv, withStage);
  const next = nextActionForIntent(updated.intentScore, updated.leadStage);
  return { event, prospect: updated, nextAction: next.action };
}
