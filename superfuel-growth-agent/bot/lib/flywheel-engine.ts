import type { Channel } from "./types.js";
import type {
  ChannelRecommendation,
  FlywheelDiagnosis,
  IcpProfile,
  IntentEvent,
  IntentSignalType,
  LeadStage,
  SellerProspect,
} from "./flywheel-types.js";

/** Weights for first-party / marketplace intent (higher = closer to buy). */
export const INTENT_WEIGHTS: Record<IntentSignalType, number> = {
  booking_completed: 40,
  booking_started: 30,
  signup_completed: 35,
  signup_started: 25,
  demo_cta_click: 22,
  pricing_page_view: 18,
  reply_to_outreach: 20,
  partner_referral_click: 18,
  competitor_compare: 16,
  case_study_view: 10,
  website_return_visit: 12,
  llm_brand_ask: 14,
  new_asin_burst: 15,
  ad_spend_surge: 14,
  marketplace_expansion: 13,
  review_velocity_spike: 12,
};

export function defaultIcp(): IcpProfile {
  return {
    id: "icp_superfuel_default",
    name: "Owner-run US Amazon brands (growth + under-resourced)",
    updatedAt: new Date().toISOString(),
    personas: ["owner_run_brand", "manufacturer", "high_drr_seller"],
    marketplaces: ["US"],
    categories: ["Home", "Kitchen", "Pets", "Beauty", "Sports", "Baby", "Office"],
    fulfillment: ["FBA"],
    monthlyRevenueMinUsd: 15000,
    monthlyRevenueMaxUsd: 500000,
    sellerAgeMonthsMin: 6,
    sellerAgeMonthsMax: 60,
    growthMomMinPct: 5,
    requireBrandRegistry: false,
    notes:
      "Sweet spot from market research: growing sellers with revenue but no full Amazon team. Avoid hobbyists and enterprise brands with big agencies unless partner motion.",
  };
}

/**
 * Probability this record is a real active ecom/Amazon seller (0-100),
 * independent of Superfuel ICP fit.
 */
export function scoreProbableSeller(p: {
  amazonStoreUrl?: string;
  brandRegistry: boolean;
  asinCount: number;
  estimatedMonthlyRevenueUsd: number;
  reviewVelocity30d: number;
  fulfillment: string;
  website?: string;
  contactRole?: string;
}): number {
  let score = 0;
  if (p.amazonStoreUrl) score += 20;
  if (p.brandRegistry) score += 15;
  if (p.asinCount >= 3) score += 10;
  if (p.asinCount >= 10) score += 5;
  if (p.estimatedMonthlyRevenueUsd >= 5000) score += 15;
  if (p.estimatedMonthlyRevenueUsd >= 25000) score += 10;
  if (p.reviewVelocity30d >= 5) score += 8;
  if (p.fulfillment === "FBA" || p.fulfillment === "SFP") score += 10;
  if (p.website) score += 5;
  const role = (p.contactRole ?? "").toLowerCase();
  if (
    role.includes("founder") ||
    role.includes("owner") ||
    role.includes("ceo") ||
    role.includes("amazon") ||
    role.includes("ecom")
  ) {
    score += 12;
  }
  return Math.min(100, score);
}

/** Fit to Superfuel ICP (0-100). */
export function scoreIcpFit(
  p: {
    marketplace: string;
    category: string;
    fulfillment: string;
    estimatedMonthlyRevenueUsd: number;
    sellerAgeMonths: number;
    growthMomPct: number;
    brandRegistry: boolean;
  },
  icp: IcpProfile,
): number {
  let score = 0;
  if (icp.marketplaces.some((m) => m.toLowerCase() === p.marketplace.toLowerCase())) {
    score += 15;
  }
  if (
    icp.categories.some((c) => p.category.toLowerCase().includes(c.toLowerCase())) ||
    icp.categories.length === 0
  ) {
    score += 10;
  }
  if (icp.fulfillment.includes(p.fulfillment as IcpProfile["fulfillment"][number])) {
    score += 15;
  }
  if (
    p.estimatedMonthlyRevenueUsd >= icp.monthlyRevenueMinUsd &&
    p.estimatedMonthlyRevenueUsd <= icp.monthlyRevenueMaxUsd
  ) {
    score += 25;
  } else if (p.estimatedMonthlyRevenueUsd > 0) {
    score += 5;
  }
  if (
    p.sellerAgeMonths >= icp.sellerAgeMonthsMin &&
    p.sellerAgeMonths <= icp.sellerAgeMonthsMax
  ) {
    score += 15;
  }
  if (p.growthMomPct >= icp.growthMomMinPct) score += 15;
  if (!icp.requireBrandRegistry || p.brandRegistry) score += 5;
  return Math.min(100, score);
}

export function scorePriority(
  probableSellerScore: number,
  icpFitScore: number,
  intentScore: number,
  growthMomPct: number,
  newAsins90d: number,
): number {
  const growthBoost = Math.min(15, Math.max(0, growthMomPct));
  const launchBoost = Math.min(10, newAsins90d * 2);
  return Math.min(
    100,
    Math.round(
      probableSellerScore * 0.25 +
        icpFitScore * 0.35 +
        Math.min(100, intentScore) * 0.25 +
        growthBoost +
        launchBoost * 0.5,
    ),
  );
}

export function recommendChannelsForProspect(
  p: Pick<SellerProspect, "leadStage" | "intentScore" | "multiMarketplace" | "asinCount">,
  playbookHitRates?: Partial<Record<Channel, number>>,
): ChannelRecommendation[] {
  const stage = p.leadStage;
  const intent = p.intentScore;
  const candidates: ChannelRecommendation[] = [];

  const bump = (channel: Channel, base: number, why: string, angle: string, stages: LeadStage[]) => {
    const hist = playbookHitRates?.[channel];
    const histBoost = hist !== undefined ? hist * 20 : 0;
    candidates.push({
      channel,
      score: Math.min(100, base + histBoost),
      why: hist !== undefined ? `${why} Historical hit-rate ${(hist * 100).toFixed(0)}%.` : why,
      bestForStages: stages,
      suggestedCampaignAngle: angle,
    });
  };

  // Cold / early
  if (stage === "prospect" || stage === "reached") {
    bump(
      "linkedin_outreach",
      70,
      "Owner-operators are reachable with personalized pain hooks.",
      "2/10 products win — plan-first Amazon ops agent",
      ["prospect", "reached"],
    );
    bump(
      "email_outreach",
      65,
      "Scalable once list is verified; reference ASIN/growth specifics.",
      "Catalogs die before 20 orders — measured flywheel help",
      ["prospect", "reached"],
    );
    bump(
      "reddit",
      55,
      "High-trust seller communities; value-first posts beat ads.",
      "Cold-start metrics (O/V, CTR) case study",
      ["prospect", "engaged"],
    );
    bump(
      "partnership",
      60,
      "PPC freelancers / 3PLs / photographers share ICP without owning full loop.",
      "Co-sell listing+image+price+ads agent",
      ["prospect", "intent"],
    );
  }

  // Mid / research
  if (stage === "engaged" || intent >= 20) {
    bump(
      "content_blog",
      50,
      "Educate on flywheel metrics while retargeting warm traffic.",
      "Why catalogs die before 20 orders",
      ["engaged", "intent"],
    );
    bump(
      "llm_seo",
      58,
      "Sellers ask LLMs for Amazon listing/PPC AI tools — earn citations.",
      "AI agent that measures listing and ad changes",
      ["engaged", "intent"],
    );
    bump(
      "paid_search",
      62,
      "Capture high-intent queries once messaging is proven in outreach.",
      "Outcome keywords, not generic AI",
      ["engaged", "intent"],
    );
  }

  // High intent / convert
  if (stage === "intent" || intent >= 40) {
    bump(
      "website_funnel",
      85,
      "Every high-intent path must land on plan-first CTA with low friction.",
      "See 30-day plan before anything changes",
      ["intent", "onboarding"],
    );
    bump(
      "newsletter",
      45,
      "Nurture multi-touch proof for long cycles.",
      "Weekly measured win stories",
      ["engaged", "intent"],
    );
  }

  if (p.multiMarketplace) {
    bump(
      "event",
      48,
      "Multi-marketplace sellers cluster at conferences.",
      "Live plan preview booth CTA",
      ["prospect", "engaged"],
    );
  }

  // Always consider paid social only for creative testing, lower default
  bump(
    "paid_social",
    stage === "prospect" ? 35 : 40,
    "Use for creative tests of pain hooks; kill fast on CPL.",
    "Pain-led creative, not feature ads",
    ["prospect", "engaged"],
  );

  return candidates.sort((a, b) => b.score - a.score).slice(0, 5);
}

export function intentLevel(score: number): "cold" | "warm" | "hot" | "buying" {
  if (score >= 70) return "buying";
  if (score >= 40) return "hot";
  if (score >= 20) return "warm";
  return "cold";
}

export function nextActionForIntent(
  score: number,
  stage: LeadStage,
): { action: string; targetStage: LeadStage } {
  const level = intentLevel(score);
  if (stage === "paying" || stage === "activated") {
    return { action: "Expand products + ask for referral/case study", targetStage: stage };
  }
  if (level === "buying" || stage === "intent") {
    return {
      action: "Route to human close + start activation checklist immediately after pay",
      targetStage: "onboarding",
    };
  }
  if (level === "hot") {
    return {
      action: "Send plan-first CTA / book 30-min; attach one niche proof card",
      targetStage: "intent",
    };
  }
  if (level === "warm") {
    return {
      action: "Nurture with one case study + soft CTA; retarget website visitors",
      targetStage: "engaged",
    };
  }
  return {
    action: "Stay in channel exploration — personalize first touch with store-specific proof",
    targetStage: "reached",
  };
}

export function diagnoseFlywheel(counts: {
  baseSize: number;
  reached: number;
  engaged: number;
  intent: number;
  onboarding: number;
  activated: number;
  paying: number;
}): FlywheelDiagnosis {
  const rate = (num: number, den: number) => (den > 0 ? num / den : null);
  const conversionRates = {
    base_to_reached: rate(counts.reached, counts.baseSize),
    reached_to_engaged: rate(counts.engaged, counts.reached),
    engaged_to_intent: rate(counts.intent, counts.engaged),
    intent_to_onboarding: rate(counts.onboarding, counts.intent),
    onboarding_to_activated: rate(counts.activated, counts.onboarding),
    activated_to_paying: rate(counts.paying, counts.activated),
  };

  // Benchmarks for an early B2B SaaS seller tool motion (directional).
  const benches: Array<{
    stage: FlywheelDiagnosis["weakestStage"];
    key: keyof typeof conversionRates;
    min: number;
    failureMode: string;
    fixNow: string[];
    featureGaps: string[];
  }> = [
    {
      stage: "base",
      key: "base_to_reached",
      min: 0.3,
      failureMode: "Wrong or stale seller base — outreach burns on non-sellers / hobbyists.",
      fixNow: [
        "Tighten ICP filters (revenue, FBA, age, growth).",
        "Refresh live seller DB monthly; drop bouncey contacts.",
        "Require probableSellerScore ≥ 60 before outreach.",
      ],
      featureGaps: [
        "Live seller DB connector (ecommdb / SellerContacts / Clay)",
        "Email verification + role enrichment waterfall",
        "ASIN/growth signal refresh job",
      ],
    },
    {
      stage: "channel",
      key: "reached_to_engaged",
      min: 0.15,
      failureMode: "Wrong channel for persona — messages never get replies/opens.",
      fixNow: [
        "Re-rank channels with recommend_channels using playbook hit-rates.",
        "Move budget from paid_social feature ads to LinkedIn/email/reddit proof.",
      ],
      featureGaps: [
        "Channel router with historical hit-rate learning",
        "Per-persona send-time / community map",
      ],
    },
    {
      stage: "campaign",
      key: "engaged_to_intent",
      min: 0.2,
      failureMode: "Channel ok but campaign/message wrong — engagement without buying intent.",
      fixNow: [
        "Swap feature pitch for pain hooks (prime catalog / flywheel).",
        "Attach niche proof cards; A/B one lever only.",
      ],
      featureGaps: [
        "Creative factory tied to pain cards",
        "Campaign×channel matcher",
        "Fail-reason tagging automation",
      ],
    },
    {
      stage: "intent",
      key: "intent_to_onboarding",
      min: 0.35,
      failureMode: "Intent not captured or not converted — leaking hot demand.",
      fixNow: [
        "Speed-to-lead on pricing/demo/booking signals (<5 min).",
        "Unify pixel + outreach replies into intent score.",
      ],
      featureGaps: [
        "First-party intent pixel + CRM webhook",
        "G2/LLM/competitor intent connectors",
        "Auto-alert when intentScore crosses hot threshold",
      ],
    },
    {
      stage: "onboarding",
      key: "onboarding_to_activated",
      min: 0.5,
      failureMode: "Signup friction — sellers pay/sign then stall before value.",
      fixNow: [
        "Plan-first activation checklist; start on 1–3 low-risk ASINs.",
        "Human assist for Seller Central connect in week 1.",
      ],
      featureGaps: [
        "Guided connect wizard",
        "Activation SLA alerts",
        "In-product first-win detector",
      ],
    },
    {
      stage: "activation",
      key: "activated_to_paying",
      min: 0.7,
      failureMode: "Value unclear before monetization / expansion — retention risk.",
      fixNow: [
        "Show measured change log weekly; expand only winning ASINs.",
        "Tie billing narrative to seller sales lift.",
      ],
      featureGaps: [
        "Revenue expansion playbooks",
        "Churn-risk model from activation lag",
      ],
    },
  ];

  let weakest = benches[0];
  let worstGap = -Infinity;
  for (const b of benches) {
    const actual = conversionRates[b.key];
    const gap = actual === null ? b.min : b.min - actual;
    if (gap > worstGap) {
      worstGap = gap;
      weakest = b;
    }
  }

  // Empty base is a special case
  if (counts.baseSize === 0) {
    return {
      weakestStage: "base",
      conversionRates,
      failureMode: "No seller base yet — flywheel cannot start.",
      fixNow: [
        "Define ICP, seed/import seller prospects, score probable sellers.",
        "Only then pick channels and campaigns.",
      ],
      featureGaps: benches[0].featureGaps,
    };
  }

  return {
    weakestStage: weakest.stage,
    conversionRates,
    failureMode: weakest.failureMode,
    fixNow: weakest.fixNow,
    featureGaps: weakest.featureGaps,
  };
}

export function aggregateIntentScore(events: IntentEvent[], halfLifeDays = 21): number {
  const now = Date.now();
  let score = 0;
  for (const e of events) {
    const ageDays = (now - new Date(e.occurredAt).getTime()) / 86400000;
    const decay = Math.pow(0.5, Math.max(0, ageDays) / halfLifeDays);
    score += e.weight * decay;
  }
  return Math.min(100, Math.round(score));
}
