import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { defaultIcp } from "../lib/flywheel-engine.js";
import { getIcp, saveIcp } from "../lib/flywheel-store.js";

export default defineTool({
  description: prompt`
    Define or update Superfuel's Ideal Customer Profile used to score the
    seller base. Call this before ranking prospects.
  `,
  effect: "write",
  inputSchema: z.object({
    name: z.string().min(3).optional(),
    marketplaces: z.array(z.string()).optional(),
    categories: z.array(z.string()).optional(),
    fulfillment: z
      .array(z.enum(["FBA", "FBM", "SFP", "1P", "unknown"]))
      .optional(),
    monthlyRevenueMinUsd: z.number().min(0).optional(),
    monthlyRevenueMaxUsd: z.number().min(0).optional(),
    sellerAgeMonthsMin: z.number().int().min(0).optional(),
    sellerAgeMonthsMax: z.number().int().min(0).optional(),
    growthMomMinPct: z.number().optional(),
    requireBrandRegistry: z.boolean().optional(),
    notes: z.string().optional(),
    resetToDefault: z.boolean().default(false),
  }),
  dryRunResult: () => ({ dryRun: true, saved: false }),
  async execute(input, ctx) {
    const current = input.resetToDefault ? defaultIcp() : await getIcp(ctx.host.kv);
    const next = {
      ...current,
      id: current.id,
      updatedAt: new Date().toISOString(),
      name: input.name ?? current.name,
      marketplaces: input.marketplaces ?? current.marketplaces,
      categories: input.categories ?? current.categories,
      fulfillment: input.fulfillment ?? current.fulfillment,
      monthlyRevenueMinUsd: input.monthlyRevenueMinUsd ?? current.monthlyRevenueMinUsd,
      monthlyRevenueMaxUsd: input.monthlyRevenueMaxUsd ?? current.monthlyRevenueMaxUsd,
      sellerAgeMonthsMin: input.sellerAgeMonthsMin ?? current.sellerAgeMonthsMin,
      sellerAgeMonthsMax: input.sellerAgeMonthsMax ?? current.sellerAgeMonthsMax,
      growthMomMinPct: input.growthMomMinPct ?? current.growthMomMinPct,
      requireBrandRegistry: input.requireBrandRegistry ?? current.requireBrandRegistry,
      notes: input.notes ?? current.notes,
    };
    await saveIcp(ctx.host.kv, next);
    return {
      saved: true,
      icp: next,
      researchNote:
        "Market practice: live seller DBs beat static CSVs; sweet spot is often growing mid-revenue FBA brands without a full in-house Amazon team.",
    };
  },
});
