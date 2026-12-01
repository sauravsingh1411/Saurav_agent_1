import type { HostKvApi, JsonValue } from "@grok/agent-sdk";
import { scoreCampaign, suggestDecision } from "./scoring.js";
import type { CampaignRecord, PlaybookEntry } from "./types.js";
import { DEFAULT_TARGETS } from "./seller-knowledge.js";

const INDEX_KEY = "growth:campaigns:index";
const PLAYBOOK_KEY = "growth:playbook";
const campaignKey = (id: string) => `growth:campaigns:${id}`;

function asCampaign(value: JsonValue | undefined): CampaignRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as unknown as CampaignRecord;
}

function asStringArray(value: JsonValue | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export async function listCampaignIds(kv: HostKvApi): Promise<string[]> {
  return asStringArray(await kv.get(INDEX_KEY));
}

export async function getCampaign(
  kv: HostKvApi,
  id: string,
): Promise<CampaignRecord | null> {
  return asCampaign(await kv.get(campaignKey(id)));
}

export async function listCampaigns(kv: HostKvApi): Promise<CampaignRecord[]> {
  const ids = await listCampaignIds(kv);
  const out: CampaignRecord[] = [];
  for (const id of ids) {
    const c = await getCampaign(kv, id);
    if (c) out.push(c);
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveCampaign(
  kv: HostKvApi,
  campaign: CampaignRecord,
): Promise<CampaignRecord> {
  const ids = await listCampaignIds(kv);
  if (!ids.includes(campaign.id)) {
    ids.unshift(campaign.id);
    await kv.put(INDEX_KEY, ids);
  }
  await kv.put(campaignKey(campaign.id), campaign as unknown as JsonValue);
  return campaign;
}

export async function getPlaybook(kv: HostKvApi): Promise<PlaybookEntry | null> {
  const value = await kv.get(PLAYBOOK_KEY);
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as unknown as PlaybookEntry;
}

export async function savePlaybook(
  kv: HostKvApi,
  playbook: PlaybookEntry,
): Promise<PlaybookEntry> {
  await kv.put(PLAYBOOK_KEY, playbook as unknown as JsonValue);
  return playbook;
}

export function newCampaignId(): string {
  return `cmp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildDemoCampaigns(now = new Date()): CampaignRecord[] {
  const iso = (daysAgo: number) =>
    new Date(now.getTime() - daysAgo * 86400000).toISOString();

  const base = {
    targets: { ...DEFAULT_TARGETS },
    demoSeed: true as const,
  };

  const drafts: Array<Omit<CampaignRecord, "score" | "decision" | "decisionReason">> = [
    {
      ...base,
      id: "cmp_demo_win_linkedin",
      createdAt: iso(14),
      updatedAt: iso(7),
      status: "measured",
      persona: "owner_run_brand",
      channel: "linkedin_outreach",
      painHook: "Too few launches become winners",
      offerCta: "See your 30-day product plan before anything changes",
      messageAngle: "2/10 products win — measured Amazon ops for the rest",
      hypothesis: "Pain-led LinkedIn to owner-run US brands books demos under $80 CPL",
      results: {
        spendUsd: 600,
        impressions: 12000,
        clicks: 420,
        leads: 18,
        demosBooked: 5,
        signups: 4,
        paidConversions: 2,
        activated7d: 2,
        notes: "Proof cards in first message helped.",
      },
    },
    {
      ...base,
      id: "cmp_demo_win_reddit",
      createdAt: iso(12),
      updatedAt: iso(5),
      status: "measured",
      persona: "owner_run_brand",
      channel: "reddit",
      painHook: "Catalogs die before 20 orders",
      offerCta: "30 min with Ben — plan first",
      messageAngle: "Cold-start flywheel help with rollback",
      hypothesis: "Reddit value posts with case metrics convert better than ads-first posts",
      results: {
        spendUsd: 0,
        impressions: 8000,
        clicks: 310,
        leads: 12,
        demosBooked: 3,
        signups: 3,
        paidConversions: 1,
        activated7d: 1,
        notes: "Organic; CPL treated as 0 — still scored on conversion quality.",
      },
    },
    {
      ...base,
      id: "cmp_demo_fail_paid_social",
      createdAt: iso(10),
      updatedAt: iso(3),
      status: "measured",
      persona: "small_seller",
      channel: "paid_social",
      painHook: "AI agent for Amazon",
      offerCta: "Sign up free",
      messageAngle: "Generic AI feature pitch",
      hypothesis: "Broad paid social with feature language will scale cheaply",
      results: {
        spendUsd: 900,
        impressions: 45000,
        clicks: 900,
        leads: 6,
        demosBooked: 0,
        signups: 1,
        paidConversions: 0,
        activated7d: 0,
        failReasonTag: "wrong_message",
        notes: "Feature pitch attracted tire-kickers; no demo intent.",
      },
    },
    {
      ...base,
      id: "cmp_demo_fail_email",
      createdAt: iso(9),
      updatedAt: iso(2),
      status: "measured",
      persona: "agency",
      channel: "email_outreach",
      painHook: "Replace your whole agency",
      offerCta: "Switch tools this week",
      messageAngle: "Displacement threat",
      hypothesis: "Agencies will adopt if we claim full replacement",
      results: {
        spendUsd: 200,
        impressions: 2000,
        clicks: 40,
        leads: 8,
        demosBooked: 1,
        signups: 0,
        paidConversions: 0,
        activated7d: 0,
        failReasonTag: "trust",
        notes: "Agencies felt threatened; better as co-sell partners.",
      },
    },
    {
      ...base,
      id: "cmp_demo_iterate_partner",
      createdAt: iso(6),
      updatedAt: iso(1),
      status: "measured",
      persona: "owner_run_brand",
      channel: "partnership",
      painHook: "Ads without the right numbers",
      offerCta: "Referral intro to Superfuel plan preview",
      messageAngle: "PPC freelancer refers listing+image+price loop",
      hypothesis: "Partner referrals beat cold outreach on paid conversion",
      results: {
        spendUsd: 900,
        impressions: 500,
        clicks: 80,
        leads: 10,
        demosBooked: 1,
        signups: 1,
        paidConversions: 0,
        activated7d: 0,
        failReasonTag: "activation_friction",
        notes: "Leads arrived but CPL high and demos weak — iterate handoff script + landing.",
      },
    },
  ];

  return drafts.map((d) => {
    const scored: CampaignRecord = { ...d, score: scoreCampaign(d as CampaignRecord) };
    const suggestion = suggestDecision(scored);
    return {
      ...scored,
      status: "decided" as const,
      decision: suggestion.decision,
      decisionReason: suggestion.reason,
      updatedAt: d.updatedAt,
    };
  });
}

export async function seedDemoIfEmpty(kv: HostKvApi): Promise<{
  seeded: boolean;
  count: number;
}> {
  const existing = await listCampaignIds(kv);
  if (existing.length > 0) return { seeded: false, count: existing.length };

  const demos = buildDemoCampaigns();
  for (const c of demos) {
    await saveCampaign(kv, c);
  }
  return { seeded: true, count: demos.length };
}
