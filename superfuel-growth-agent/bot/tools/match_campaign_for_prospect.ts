import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { PAIN_CARDS } from "../lib/seller-knowledge.js";
import { recommendChannelsForProspect } from "../lib/flywheel-engine.js";
import { getProspect } from "../lib/flywheel-store.js";
import { getPlaybook, newCampaignId, saveCampaign } from "../lib/store.js";
import { DEFAULT_TARGETS } from "../lib/seller-knowledge.js";
import type { CampaignRecord, Channel } from "../lib/types.js";

export default defineTool({
  description: prompt`
    Identify the right campaign for a prospect's best channel: pick pain hook,
    angle, CTA, and optionally save a propose_campaign-compatible record.
  `,
  effect: "write",
  inputSchema: z.object({
    prospectId: z.string().min(3),
    channel: z
      .enum([
        "linkedin_outreach",
        "email_outreach",
        "paid_search",
        "paid_social",
        "reddit",
        "content_blog",
        "newsletter",
        "partnership",
        "event",
        "llm_seo",
        "website_funnel",
      ])
      .optional(),
    saveCampaign: z.boolean().default(true),
  }),
  dryRunResult: ({ prospectId }) => ({ dryRun: true, prospectId }),
  async execute({ prospectId, channel, saveCampaign: shouldSave }, ctx) {
    const prospect = await getProspect(ctx.host.kv, prospectId);
    if (!prospect) {
      return { ok: false as const, error: `Unknown prospectId: ${prospectId}` };
    }

    const playbook = await getPlaybook(ctx.host.kv);
    const hitRates: Partial<Record<Channel, number>> = {};
    for (const row of playbook?.channelRanks ?? []) {
      hitRates[row.channel] = row.hitRate;
    }

    const recs = recommendChannelsForProspect(
      {
        leadStage: prospect.leadStage,
        intentScore: prospect.intentScore,
        multiMarketplace: prospect.multiMarketplace,
        asinCount: prospect.asinCount,
      },
      hitRates,
    );
    const chosen = channel
      ? recs.find((r) => r.channel === channel) ?? {
          channel,
          score: 50,
          why: "User-selected channel",
          bestForStages: [prospect.leadStage],
          suggestedCampaignAngle: "Pain-led outcome pitch",
        }
      : recs[0];

    if (!chosen) {
      return { ok: false as const, error: "No channel recommendation available." };
    }

    const pain =
      prospect.growthMomPct >= 15
        ? PAIN_CARDS.find((p) => p.id === "no_ops_bandwidth")
        : prospect.newAsins90d >= 3
          ? PAIN_CARDS.find((p) => p.id === "low_prime_hit_rate")
          : PAIN_CARDS.find((p) => p.id === "catalogs_die_before_20");

    const selectedPain = pain ?? PAIN_CARDS[0];
    const message = {
      persona: "owner_run_brand" as const,
      channel: chosen.channel,
      painHook: selectedPain.title,
      offerCta: "See your 30-day product plan before anything changes",
      messageAngle: `${chosen.suggestedCampaignAngle} · ${selectedPain.pitchLine}`,
      hypothesis: `For ${prospect.brandName}, ${chosen.channel} + "${selectedPain.title}" converts because ${chosen.why}`,
      personalization: [
        prospect.category ? `category=${prospect.category}` : null,
        `ASINs=${prospect.asinCount}`,
        `growthMoM=${prospect.growthMomPct}%`,
        prospect.brandRegistry ? "Brand Registry" : null,
      ].filter(Boolean),
      proofAngles: selectedPain.proofAngles,
    };

    let campaign: CampaignRecord | null = null;
    if (shouldSave) {
      const now = new Date().toISOString();
      campaign = {
        id: newCampaignId(),
        createdAt: now,
        updatedAt: now,
        status: "proposed",
        persona: message.persona,
        channel: message.channel,
        painHook: message.painHook,
        offerCta: message.offerCta,
        messageAngle: message.messageAngle,
        hypothesis: message.hypothesis,
        targets: { ...DEFAULT_TARGETS },
      };
      await saveCampaign(ctx.host.kv, campaign);
    }

    return {
      ok: true as const,
      prospect: { id: prospect.id, brandName: prospect.brandName },
      channelChoice: chosen,
      campaignDraft: message,
      campaign,
      nextStep:
        "Send the campaign, then record_intent_signal / record_campaign_result as replies and conversions arrive.",
    };
  },
});
