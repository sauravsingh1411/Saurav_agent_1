import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { recommendChannelsForProspect } from "../lib/flywheel-engine.js";
import { getPlaybook } from "../lib/store.js";
import { getProspect, listProspects } from "../lib/flywheel-store.js";
import type { Channel } from "../lib/types.js";

export default defineTool({
  description: prompt`
    Identify the right marketing channels for a prospect or for the top of
    the seller base, blending stage/intent with historical campaign hit-rates.
  `,
  effect: "read",
  inputSchema: z.object({
    prospectId: z.string().optional(),
    useTopProspect: z.boolean().default(true),
  }),
  async execute({ prospectId, useTopProspect }, ctx) {
    let prospect = prospectId ? await getProspect(ctx.host.kv, prospectId) : null;
    if (!prospect && useTopProspect) {
      const ranked = await listProspects(ctx.host.kv);
      prospect = ranked[0] ?? null;
    }
    if (!prospect) {
      return {
        ok: false as const,
        error: "No prospect found. Seed/upsert seller base first.",
      };
    }

    const playbook = await getPlaybook(ctx.host.kv);
    const hitRates: Partial<Record<Channel, number>> = {};
    for (const row of playbook?.channelRanks ?? []) {
      hitRates[row.channel] = row.hitRate;
    }

    const recommendations = recommendChannelsForProspect(
      {
        leadStage: prospect.leadStage,
        intentScore: prospect.intentScore,
        multiMarketplace: prospect.multiMarketplace,
        asinCount: prospect.asinCount,
      },
      hitRates,
    );

    return {
      ok: true as const,
      prospect: {
        id: prospect.id,
        brandName: prospect.brandName,
        leadStage: prospect.leadStage,
        intentScore: prospect.intentScore,
        priorityScore: prospect.priorityScore,
      },
      recommendations,
      howToUse:
        "Take top channel + suggestedCampaignAngle into propose_campaign / match_campaign_for_prospect.",
    };
  },
});
