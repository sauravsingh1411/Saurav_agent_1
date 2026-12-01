import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { DEFAULT_TARGETS } from "../lib/seller-knowledge.js";
import { newCampaignId, saveCampaign } from "../lib/store.js";
import type { CampaignRecord } from "../lib/types.js";

export default defineTool({
  description: prompt`
    Create and store a marketing campaign hypothesis for Superfuel acquisition.
    Call list_seller_pains first when the pain hook is unclear. Returns the
    saved campaign id for later result recording.
  `,
  effect: "write",
  inputSchema: z.object({
    persona: z.enum([
      "owner_run_brand",
      "manufacturer",
      "wholesaler",
      "high_drr_seller",
      "small_seller",
      "agency",
    ]),
    channel: z.enum([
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
    ]),
    painHook: z.string().min(4).describe("Seller pain in their words / short hook."),
    offerCta: z.string().min(4).describe("Concrete CTA / offer."),
    messageAngle: z.string().min(4),
    hypothesis: z.string().min(8).describe("What we believe will happen and why."),
    targets: z
      .object({
        cplUsd: z.number().positive().default(DEFAULT_TARGETS.cplUsd),
        demoBookRate: z.number().min(0).max(1).default(DEFAULT_TARGETS.demoBookRate),
        paidConversionRate: z
          .number()
          .min(0)
          .max(1)
          .default(DEFAULT_TARGETS.paidConversionRate),
      })
      .default(DEFAULT_TARGETS),
  }),
  dryRunResult: (input) => ({
    dryRun: true,
    campaign: {
      id: "cmp_dry_run",
      status: "proposed",
      ...input,
    },
  }),
  async execute(input, ctx) {
    const now = new Date().toISOString();
    const campaign: CampaignRecord = {
      id: newCampaignId(),
      createdAt: now,
      updatedAt: now,
      status: "proposed",
      persona: input.persona,
      channel: input.channel,
      painHook: input.painHook,
      offerCta: input.offerCta,
      messageAngle: input.messageAngle,
      hypothesis: input.hypothesis,
      targets: input.targets,
    };
    await saveCampaign(ctx.host.kv, campaign);
    return {
      saved: true,
      campaign,
      nextStep:
        "After the campaign runs, call record_campaign_result with this id and metrics.",
    };
  },
});
