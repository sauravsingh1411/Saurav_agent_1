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

export type ChannelStatus = "active" | "paused" | "testing" | "suggested";
export type ChannelRec = "push" | "cut" | "hold" | "explore";

export type Seller = {
  id: string;
  brandName: string;
  contactName?: string;
  contactRole?: string;
  email?: string;
  marketplace: string;
  category: string;
  fulfillment: string;
  estimatedMonthlyRevenueUsd: number;
  sellerAgeMonths: number;
  asinCount: number;
  brandRegistry: boolean;
  growthMomPct: number;
  reviewVelocity30d: number;
  newAsins90d: number;
  multiMarketplace: boolean;
  amazonStoreUrl?: string;
  website?: string;
  sources: string[];
  probableSellerScore: number;
  icpFitScore: number;
  priorityScore: number;
  intentScore: number;
  leadStage: LeadStage;
  recommendedChannels: string[];
  notes?: string;
  demoSeed?: boolean;
};

export type Channel = {
  id: string;
  name: string;
  status: ChannelStatus;
  trendNote: string;
  hitRate: number;
  spendUsd: number;
  leads: number;
  recommendation: ChannelRec;
};

export type Campaign = {
  id: string;
  name: string;
  persona: string;
  channelId: string;
  painHook: string;
  offerCta: string;
  messageAngle: string;
  hypothesis: string;
  status: string;
  decision?: string;
  targetCplUsd: number;
  targetDemoRate: number;
  targetPaidRate: number;
  spendUsd: number;
  impressions: number;
  clicks: number;
  leads: number;
  demosBooked: number;
  signups: number;
  paidConversions: number;
  activated7d: number;
  cplUsd?: number;
  demoRate?: number;
  paidRate?: number;
  hitTargets: boolean;
  failReason?: string;
};

export type IntentEvent = {
  id: string;
  sellerId: string;
  eventType: string;
  weight: number;
  evidence: string;
  channelId?: string;
  source: string;
  occurredAt: string;
};

export type Icp = {
  id: string;
  name: string;
  marketplaces: string[];
  categories: string[];
  fulfillment: string[];
  monthlyRevenueMinUsd: number;
  monthlyRevenueMaxUsd: number;
  sellerAgeMonthsMin: number;
  sellerAgeMonthsMax: number;
  growthMomMinPct: number;
  requireBrandRegistry: boolean;
  notes: string;
};

export type StoreSnapshot = {
  icp: Icp;
  sellers: Seller[];
  channels: Channel[];
  campaigns: Campaign[];
  intentEvents: IntentEvent[];
};
