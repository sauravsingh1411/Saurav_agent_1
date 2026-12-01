import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { intentLevel } from "../lib/flywheel-engine.js";
import { recordIntentAndUpdate } from "../lib/flywheel-store.js";

export default defineTool({
  description: prompt`
    Record a buying-intent action for a seller prospect (pricing view, demo
    click, outreach reply, booking, competitor compare, ASIN burst, etc.).
    Updates intent score and recommended next conversion action.
  `,
  effect: "write",
  inputSchema: z.object({
    prospectId: z.string().min(3),
    type: z.enum([
      "pricing_page_view",
      "demo_cta_click",
      "case_study_view",
      "reply_to_outreach",
      "booking_started",
      "booking_completed",
      "competitor_compare",
      "llm_brand_ask",
      "partner_referral_click",
      "new_asin_burst",
      "ad_spend_surge",
      "marketplace_expansion",
      "review_velocity_spike",
      "website_return_visit",
      "signup_started",
      "signup_completed",
    ]),
    evidence: z.string().min(3),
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
    source: z
      .enum([
        "amazon_public",
        "seller_database",
        "linkedin",
        "website_pixel",
        "email_engagement",
        "partner",
        "manual",
        "demo_seed",
      ])
      .default("manual"),
  }),
  dryRunResult: ({ prospectId, type }) => ({ dryRun: true, prospectId, type }),
  async execute(input, ctx) {
    try {
      const { event, prospect, nextAction } = await recordIntentAndUpdate(ctx.host.kv, {
        prospectId: input.prospectId,
        type: input.type,
        evidence: input.evidence,
        channel: input.channel,
        source: input.source,
      });
      return {
        ok: true as const,
        event,
        prospect: {
          id: prospect.id,
          brandName: prospect.brandName,
          leadStage: prospect.leadStage,
          intentScore: prospect.intentScore,
          intentLevel: intentLevel(prospect.intentScore),
          priorityScore: prospect.priorityScore,
          recommendedChannels: prospect.recommendedChannels,
        },
        nextAction,
      };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
});
