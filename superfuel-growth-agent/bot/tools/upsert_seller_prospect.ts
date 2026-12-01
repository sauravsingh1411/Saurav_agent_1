import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { upsertScoredProspect } from "../lib/flywheel-store.js";

export default defineTool({
  description: prompt`
    Add or update a seller prospect in the durable seller base. Scores
    probable-ecom-seller likelihood and ICP fit from firmographic signals
    (store URL, Brand Registry, ASINs, revenue, growth, role, etc.).
  `,
  effect: "write",
  inputSchema: z.object({
    prospectId: z.string().optional(),
    brandName: z.string().min(1),
    contactName: z.string().optional(),
    contactRole: z.string().optional(),
    email: z.string().optional(),
    linkedinUrl: z.string().optional(),
    website: z.string().optional(),
    amazonStoreUrl: z.string().optional(),
    marketplace: z.string().default("US"),
    category: z.string().default("Unknown"),
    fulfillment: z.enum(["FBA", "FBM", "SFP", "1P", "unknown"]).default("unknown"),
    estimatedMonthlyRevenueUsd: z.number().min(0).default(0),
    sellerAgeMonths: z.number().int().min(0).default(0),
    asinCount: z.number().int().min(0).default(0),
    brandRegistry: z.boolean().default(false),
    growthMomPct: z.number().default(0),
    reviewVelocity30d: z.number().min(0).default(0),
    newAsins90d: z.number().int().min(0).default(0),
    multiMarketplace: z.boolean().default(false),
    sources: z
      .array(
        z.enum([
          "amazon_public",
          "seller_database",
          "linkedin",
          "website_pixel",
          "email_engagement",
          "partner",
          "manual",
          "demo_seed",
        ]),
      )
      .default(["manual"]),
    notes: z.string().optional(),
  }),
  dryRunResult: ({ brandName }) => ({ dryRun: true, brandName }),
  async execute(input, ctx) {
    const prospect = await upsertScoredProspect(
      ctx.host.kv,
      {
        brandName: input.brandName,
        contactName: input.contactName,
        contactRole: input.contactRole,
        email: input.email,
        linkedinUrl: input.linkedinUrl,
        website: input.website,
        amazonStoreUrl: input.amazonStoreUrl,
        marketplace: input.marketplace,
        category: input.category,
        fulfillment: input.fulfillment,
        estimatedMonthlyRevenueUsd: input.estimatedMonthlyRevenueUsd,
        sellerAgeMonths: input.sellerAgeMonths,
        asinCount: input.asinCount,
        brandRegistry: input.brandRegistry,
        growthMomPct: input.growthMomPct,
        reviewVelocity30d: input.reviewVelocity30d,
        newAsins90d: input.newAsins90d,
        multiMarketplace: input.multiMarketplace,
        sources: input.sources,
        notes: input.notes,
      },
      input.prospectId,
    );

    return {
      prospect,
      verdict:
        prospect.probableSellerScore >= 60 && prospect.icpFitScore >= 55
          ? "priority_outbound"
          : prospect.probableSellerScore >= 60
            ? "seller_but_weak_icp"
            : "likely_not_target",
      nextStep:
        "Call rank_seller_base or recommend_channels for this prospectId.",
    };
  },
});
