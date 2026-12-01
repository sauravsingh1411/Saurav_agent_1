import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { diagnoseFlywheel } from "../lib/flywheel-engine.js";
import { listProspects, stageCounts } from "../lib/flywheel-store.js";
import { getPlaybook, listCampaigns } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Diagnose which flywheel stage is failing (base → channel → campaign →
    intent → onboarding → activation → revenue) and which agent features to
    add or fix next.
  `,
  effect: "read",
  inputSchema: z.object({
    includeFeatureBacklog: z.boolean().default(true),
  }),
  async execute({ includeFeatureBacklog }, ctx) {
    const prospects = await listProspects(ctx.host.kv);
    const campaigns = await listCampaigns(ctx.host.kv);
    const playbook = await getPlaybook(ctx.host.kv);
    const counts = stageCounts(prospects);
    const diagnosis = diagnoseFlywheel(counts);

    const measured = campaigns.filter(
      (c) => c.status === "measured" || c.status === "decided",
    );
    const campaignHitRate = measured.length
      ? measured.filter((c) => c.score?.hitTargets).length / measured.length
      : playbook?.campaignHitRate ?? null;

    return {
      flywheel: [
        "1. Right base (scored seller DB)",
        "2. Right channel",
        "3. Right campaign",
        "4. Intent detection",
        "5. Onboarding → activation → revenue",
      ],
      counts,
      campaignHitRate,
      diagnosis,
      featureBacklog: includeFeatureBacklog
        ? [
            ...diagnosis.featureGaps,
            "Clay/waterfall enrichment for founder emails",
            "Bombora/G2-style topic intent for Amazon PPC / listing tools",
            "Website pixel → intentScore webhook",
            "Monthly live seller-DB refresh + bounce scrub",
            "Self-heal: auto pause channels when hit-rate collapses",
          ]
        : [],
      principle:
        "If any stage fails, revenue fails. Fix the weakest conversion rate first — do not scale a broken stage.",
    };
  },
});
