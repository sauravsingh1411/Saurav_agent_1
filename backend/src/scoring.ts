import type { Icp, Seller } from "./types.js";

export function scoreProbableSeller(s: Partial<Seller>): number {
  let score = 0;
  if (s.amazonStoreUrl) score += 20;
  if (s.brandRegistry) score += 15;
  if ((s.asinCount ?? 0) >= 3) score += 10;
  if ((s.asinCount ?? 0) >= 10) score += 5;
  if ((s.estimatedMonthlyRevenueUsd ?? 0) >= 5000) score += 15;
  if ((s.estimatedMonthlyRevenueUsd ?? 0) >= 25000) score += 10;
  if ((s.reviewVelocity30d ?? 0) >= 5) score += 8;
  if (s.fulfillment === "FBA" || s.fulfillment === "SFP") score += 10;
  if (s.website) score += 5;
  const role = (s.contactRole ?? "").toLowerCase();
  if (/founder|owner|ceo|amazon|ecom/.test(role)) score += 12;
  return Math.min(100, score);
}

export function scoreIcpFit(s: Partial<Seller>, icp: Icp): number {
  let score = 0;
  if (icp.marketplaces.some((m) => m.toLowerCase() === (s.marketplace ?? "").toLowerCase())) score += 15;
  if (icp.categories.some((c) => (s.category ?? "").toLowerCase().includes(c.toLowerCase()))) score += 10;
  if (icp.fulfillment.includes((s.fulfillment as Icp["fulfillment"][number]) ?? "unknown")) score += 15;
  const rev = s.estimatedMonthlyRevenueUsd ?? 0;
  if (rev >= icp.monthlyRevenueMinUsd && rev <= icp.monthlyRevenueMaxUsd) score += 25;
  else if (rev > 0) score += 5;
  const age = s.sellerAgeMonths ?? 0;
  if (age >= icp.sellerAgeMonthsMin && age <= icp.sellerAgeMonthsMax) score += 15;
  if ((s.growthMomPct ?? 0) >= icp.growthMomMinPct) score += 15;
  if (!icp.requireBrandRegistry || s.brandRegistry) score += 5;
  return Math.min(100, score);
}

export function scorePriority(s: Seller): number {
  return Math.min(
    100,
    Math.round(
      s.probableSellerScore * 0.25 +
        s.icpFitScore * 0.35 +
        Math.min(100, s.intentScore) * 0.25 +
        Math.min(15, Math.max(0, s.growthMomPct)) +
        Math.min(10, s.newAsins90d * 2) * 0.5,
    ),
  );
}

export const INTENT_WEIGHTS: Record<string, number> = {
  pricing_page_view: 18,
  demo_cta_click: 22,
  case_study_view: 10,
  reply_to_outreach: 20,
  booking_started: 30,
  booking_completed: 40,
  competitor_compare: 16,
  llm_brand_ask: 14,
  partner_referral_click: 18,
  new_asin_burst: 15,
  ad_spend_surge: 14,
  marketplace_expansion: 13,
  review_velocity_spike: 12,
  website_return_visit: 12,
  signup_started: 25,
  signup_completed: 35,
};

export function aggregateIntent(weights: Array<{ weight: number; occurredAt: string }>): number {
  const now = Date.now();
  let score = 0;
  for (const e of weights) {
    const ageDays = (now - new Date(e.occurredAt).getTime()) / 86400000;
    score += e.weight * Math.pow(0.5, Math.max(0, ageDays) / 21);
  }
  return Math.min(100, Math.round(score));
}
