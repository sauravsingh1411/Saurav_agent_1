import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { scoreCampaign, suggestDecision } from "../lib/scoring.js";
import { getCampaign, saveCampaign } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Record input/output metrics for a proposed campaign, score against targets,
    and suggest scale / iterate / kill. Prefer real numbers; tag fail reasons
    so learn_from_results can improve the playbook.
  `,
  effect: "write",
  inputSchema: z.object({
    campaignId: z.string().min(3),
    spendUsd: z.number().min(0),
    impressions: z.number().int().min(0),
    clicks: z.number().int().min(0),
    leads: z.number().int().min(0),
    demosBooked: z.number().int().min(0),
    signups: z.number().int().min(0),
    paidConversions: z.number().int().min(0),
    activated7d: z.number().int().min(0),
    failReasonTag: z
      .enum([
        "wrong_audience",
        "wrong_message",
        "weak_proof",
        "signup_friction",
        "activation_friction",
        "price",
        "trust",
        "timing",
        "other",
      ])
      .optional(),
    notes: z.string().optional(),
    applyDecision: z
      .boolean()
      .default(true)
      .describe("If true, store the suggested decision on the campaign."),
  }),
  dryRunResult: ({ campaignId }) => ({
    dryRun: true,
    campaignId,
    scored: true,
  }),
  async execute(input, ctx) {
    const existing = await getCampaign(ctx.host.kv, input.campaignId);
    if (!existing) {
      return {
        ok: false as const,
        error: `Unknown campaignId: ${input.campaignId}`,
      };
    }

    const updated = {
      ...existing,
      updatedAt: new Date().toISOString(),
      status: "measured" as const,
      results: {
        spendUsd: input.spendUsd,
        impressions: input.impressions,
        clicks: input.clicks,
        leads: input.leads,
        demosBooked: input.demosBooked,
        signups: input.signups,
        paidConversions: input.paidConversions,
        activated7d: input.activated7d,
        failReasonTag: input.failReasonTag,
        notes: input.notes,
      },
    };

    const score = scoreCampaign(updated);
    const suggestion = suggestDecision({ ...updated, score });
    const finalCampaign = {
      ...updated,
      score,
      status: input.applyDecision ? ("decided" as const) : ("measured" as const),
      decision: input.applyDecision ? suggestion.decision : updated.decision,
      decisionReason: input.applyDecision
        ? suggestion.reason
        : updated.decisionReason,
    };

    await saveCampaign(ctx.host.kv, finalCampaign);

    return {
      ok: true as const,
      campaign: finalCampaign,
      suggestion,
      northStarReminder:
        "Judge progress by paying sellers + activation quality, not vanity reach.",
    };
  },
});
