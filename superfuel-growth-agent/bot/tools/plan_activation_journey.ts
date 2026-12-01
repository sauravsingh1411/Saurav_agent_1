import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import type { ActivationPlan } from "../lib/types.js";

export default defineTool({
  description: prompt`
    Build a hassle-free activation journey for a newly converted Superfuel
    seller so they reach first measured value quickly (retention prerequisite).
  `,
  effect: "read",
  inputSchema: z.object({
    sellerName: z.string().min(1),
    persona: z.enum([
      "owner_run_brand",
      "manufacturer",
      "wholesaler",
      "high_drr_seller",
      "small_seller",
      "agency",
    ]),
    productCountHint: z.number().int().min(1).max(500).default(5),
    riskTolerance: z.enum(["low", "medium", "high"]).default("low"),
  }),
  async execute({ sellerName, persona, productCountHint, riskTolerance }) {
    const startCount =
      riskTolerance === "low"
        ? Math.min(3, productCountHint)
        : riskTolerance === "medium"
          ? Math.min(8, productCountHint)
          : Math.min(15, productCountHint);

    const plan: ActivationPlan = {
      sellerName,
      persona,
      firstValueMetric:
        "At least one measured positive sales move on a connected product within 14 days",
      riskFlags: [
        riskTolerance === "high"
          ? "High risk tolerance — still keep best sellers human-owned initially."
          : "Default to low-risk / underperforming ASINs first.",
        persona === "agency"
          ? "Agency user — position Superfuel as co-pilot, not replacement."
          : "Owner-led — emphasize time saved and plan-first trust.",
      ],
      steps: [
        {
          day: "Day 0",
          action: "Welcome + calendar 30-min with Ben/CSM; set expectation: plan before changes.",
          successSignal: "Call booked or async plan request submitted",
        },
        {
          day: "Day 1",
          action: `Connect Seller Central / ads access; pick ${startCount} low-risk products (not crown jewels).`,
          successSignal: "Products connected + access verified",
        },
        {
          day: "Day 1-2",
          action: "Set guardrails: price range, max price change %, ACoS limit, highest bid, custom rules.",
          successSignal: "Limits saved on every connected product",
        },
        {
          day: "Day 2",
          action: "Review agent 30-day plan per product (listing/image/price/ads hypotheses).",
          successSignal: "Seller approves plan start (or async acknowledge)",
        },
        {
          day: "Day 3-7",
          action: "Agent executes daily; send short change log (observed → did → result).",
          successSignal: "≥1 measured change with sales read; no unresolved regressions",
        },
        {
          day: "Day 8-14",
          action: "Weekly update; expand only products with positive measured lift.",
          successSignal: "Activation: paid seller with first measured win + retention intent",
        },
        {
          day: "Day 30",
          action: "Decision review: keep / expand / pause based on sales and profit, not vibes.",
          successSignal: "Explicit expansion or continue decision recorded",
        },
      ],
    };

    return {
      plan,
      onboardingPrinciple:
        "Smooth activation is part of marketing — CAC is wasted without time-to-value.",
    };
  },
});
