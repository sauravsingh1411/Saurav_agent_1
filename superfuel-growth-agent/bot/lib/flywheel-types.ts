import type { Channel, SellerPersona } from "./types.js";

/** Stages of the acquisition → revenue flywheel. */
export type FlywheelStage =
  | "base"
  | "channel"
  | "campaign"
  | "intent"
  | "onboarding"
  | "activation"
  | "revenue";

export type LeadStage =
  | "prospect"
  | "reached"
  | "engaged"
  | "intent"
  | "onboarding"
  | "activated"
  | "paying"
  | "churned"
  | "disqualified";

export type IntentSignalType =
  | "pricing_page_view"
  | "demo_cta_click"
  | "case_study_view"
  | "reply_to_outreach"
  | "booking_started"
  | "booking_completed"
  | "competitor_compare"
  | "llm_brand_ask"
  | "partner_referral_click"
  | "new_asin_burst"
  | "ad_spend_surge"
  | "marketplace_expansion"
  | "review_velocity_spike"
  | "website_return_visit"
  | "signup_started"
  | "signup_completed";

export type DataSource =
  | "amazon_public"
  | "seller_database"
  | "linkedin"
  | "website_pixel"
  | "email_engagement"
  | "partner"
  | "manual"
  | "demo_seed";

export type IcpProfile = {
  id: string;
  name: string;
  updatedAt: string;
  personas: SellerPersona[];
  marketplaces: string[];
  categories: string[];
  fulfillment: Array<"FBA" | "FBM" | "SFP" | "1P" | "unknown">;
  monthlyRevenueMinUsd: number;
  monthlyRevenueMaxUsd: number;
  sellerAgeMonthsMin: number;
  sellerAgeMonthsMax: number;
  growthMomMinPct: number;
  requireBrandRegistry: boolean;
  notes: string;
};

export type SellerProspect = {
  id: string;
  createdAt: string;
  updatedAt: string;
  brandName: string;
  contactName?: string;
  contactRole?: string;
  email?: string;
  linkedinUrl?: string;
  website?: string;
  amazonStoreUrl?: string;
  marketplace: string;
  category: string;
  fulfillment: "FBA" | "FBM" | "SFP" | "1P" | "unknown";
  estimatedMonthlyRevenueUsd: number;
  sellerAgeMonths: number;
  asinCount: number;
  brandRegistry: boolean;
  growthMomPct: number;
  reviewVelocity30d: number;
  newAsins90d: number;
  multiMarketplace: boolean;
  sources: DataSource[];
  probableSellerScore: number;
  icpFitScore: number;
  priorityScore: number;
  leadStage: LeadStage;
  intentScore: number;
  lastIntentAt?: string;
  recommendedChannels: Channel[];
  notes?: string;
  demoSeed?: boolean;
};

export type IntentEvent = {
  id: string;
  prospectId: string;
  type: IntentSignalType;
  weight: number;
  occurredAt: string;
  channel?: Channel;
  evidence: string;
  source: DataSource;
};

export type ChannelRecommendation = {
  channel: Channel;
  score: number;
  why: string;
  bestForStages: LeadStage[];
  suggestedCampaignAngle: string;
};

export type FlywheelDiagnosis = {
  weakestStage: FlywheelStage;
  conversionRates: Record<string, number | null>;
  failureMode: string;
  fixNow: string[];
  featureGaps: string[];
};
