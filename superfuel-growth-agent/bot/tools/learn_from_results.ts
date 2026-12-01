import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { buildPlaybook } from "../lib/scoring.js";
import { listCampaigns, savePlaybook, seedDemoIfEmpty } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Compare succeed vs fail campaigns, update the durable growth playbook, and
    return next hypotheses. Prefer this over asking sellers what went well —
    learn from structured experiment data.
  `,
  effect: "write",
  inputSchema: z.object({
    seedDemoIfEmpty: z
      .boolean()
      .default(true)
      .describe("If no campaigns exist, load demo history so learning is demonstrable."),
  }),
  dryRunResult: () => ({
    dryRun: true,
    playbookUpdated: false,
  }),
  async execute({ seedDemoIfEmpty: shouldSeed }, ctx) {
    if (shouldSeed) {
      await seedDemoIfEmpty(ctx.host.kv);
    }

    const campaigns = await listCampaigns(ctx.host.kv);
    const playbook = buildPlaybook(campaigns);
    await savePlaybook(ctx.host.kv, playbook);

    return {
      playbookUpdated: true,
      playbook,
      summary: {
        measuredCount: playbook.measuredCount,
        campaignHitRate: playbook.campaignHitRate,
        topChannel: playbook.channelRanks[0] ?? null,
        topPersona: playbook.personaRanks[0] ?? null,
      },
      instruction:
        "Use nextHypotheses for propose_campaign. Scale winning patterns; do not repeat losingPatterns without a single-lever change.",
    };
  },
});
