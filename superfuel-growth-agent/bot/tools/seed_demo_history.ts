import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listCampaigns, seedDemoIfEmpty } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Seed demo succeed/fail campaign history when the store is empty so the
    self-improvement loop is demonstrable without waiting for live spend.
  `,
  effect: "write",
  inputSchema: z.object({}),
  dryRunResult: () => ({ dryRun: true, seeded: false }),
  async execute(_input, ctx) {
    const result = await seedDemoIfEmpty(ctx.host.kv);
    const campaigns = await listCampaigns(ctx.host.kv);
    return {
      ...result,
      campaignIds: campaigns.map((c) => c.id),
      nextStep: "Call learn_from_results, then propose_campaign using nextHypotheses.",
    };
  },
});
