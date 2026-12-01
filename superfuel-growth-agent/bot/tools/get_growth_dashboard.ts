import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { getPlaybook, listCampaigns } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Read the growth dashboard: campaign list, hit rate, and current playbook.
    Use for status checks and progress reporting. If empty, call seed_demo_history
    then learn_from_results.
  `,
  effect: "read",
  inputSchema: z.object({
    limit: z.number().int().min(1).max(50).default(20),
  }),
  async execute({ limit }, ctx) {
    const campaigns = await listCampaigns(ctx.host.kv);
    const playbook = await getPlaybook(ctx.host.kv);
    const measured = campaigns.filter(
      (c) => c.status === "measured" || c.status === "decided",
    );
    const hits = measured.filter((c) => c.score?.hitTargets).length;

    return {
      kpis: {
        campaignsTotal: campaigns.length,
        measuredCount: measured.length,
        hitRate: measured.length ? hits / measured.length : 0,
        payingSellerProxy: measured.reduce(
          (sum, c) => sum + (c.results?.paidConversions ?? 0),
          0,
        ),
        activatedProxy: measured.reduce(
          (sum, c) => sum + (c.results?.activated7d ?? 0),
          0,
        ),
      },
      playbook,
      campaigns: campaigns.slice(0, limit).map((c) => ({
        id: c.id,
        status: c.status,
        persona: c.persona,
        channel: c.channel,
        painHook: c.painHook,
        decision: c.decision ?? null,
        hitTargets: c.score?.hitTargets ?? null,
        cplUsd: c.score?.cplUsd ?? null,
        demoSeed: c.demoSeed ?? false,
      })),
      emptyHint:
        campaigns.length === 0
          ? "Store empty. Call seed_demo_history or propose_campaign."
          : null,
    };
  },
});
