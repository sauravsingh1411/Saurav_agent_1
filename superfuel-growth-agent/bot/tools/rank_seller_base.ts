import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { getIcp, listProspects } from "../lib/flywheel-store.js";

export default defineTool({
  description: prompt`
    Rank the seller-base database by priority (probable seller × ICP fit ×
    intent × growth). Returns the most important list to target first.
  `,
  effect: "read",
  inputSchema: z.object({
    minProbableSellerScore: z.number().min(0).max(100).default(60),
    minIcpFitScore: z.number().min(0).max(100).default(50),
    limit: z.number().int().min(1).max(100).default(20),
  }),
  async execute({ minProbableSellerScore, minIcpFitScore, limit }, ctx) {
    const icp = await getIcp(ctx.host.kv);
    const all = await listProspects(ctx.host.kv);
    const filtered = all.filter(
      (p) =>
        p.probableSellerScore >= minProbableSellerScore &&
        p.icpFitScore >= minIcpFitScore &&
        p.leadStage !== "disqualified" &&
        p.leadStage !== "churned",
    );

    return {
      icpName: icp.name,
      totalInBase: all.length,
      matching: filtered.length,
      mostImportant: filtered.slice(0, limit).map((p, idx) => ({
        rank: idx + 1,
        id: p.id,
        brandName: p.brandName,
        priorityScore: p.priorityScore,
        probableSellerScore: p.probableSellerScore,
        icpFitScore: p.icpFitScore,
        intentScore: p.intentScore,
        leadStage: p.leadStage,
        growthMomPct: p.growthMomPct,
        recommendedChannels: p.recommendedChannels,
        whyImportant: [
          p.growthMomPct >= 15 ? "fast growth" : null,
          p.newAsins90d >= 3 ? "launching ASINs" : null,
          p.brandRegistry ? "brand registry" : null,
          p.intentScore >= 40 ? "hot intent" : null,
        ].filter(Boolean),
      })),
      droppedAsUnlikelySellers: all
        .filter((p) => p.probableSellerScore < minProbableSellerScore)
        .slice(0, 5)
        .map((p) => ({
          id: p.id,
          brandName: p.brandName,
          probableSellerScore: p.probableSellerScore,
        })),
      emptyHint:
        all.length === 0
          ? "Base empty. Call seed_seller_base or upsert_seller_prospect."
          : null,
    };
  },
});
