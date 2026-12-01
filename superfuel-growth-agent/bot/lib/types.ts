/** Shared JSON-safe shapes for the growth agent store. */

export type SellerPersona =
  | "owner_run_brand"
  | "manufacturer"
  | "wholesaler"
  | "high_drr_seller"
  | "small_seller"
  | "agency";

export type Channel =
  | "linkedin_outreach"
  | "email_outreach"
  | "paid_search"
  | "paid_social"
  | "reddit"
  | "content_blog"
  | "newsletter"
  | "partnership"
  | "event"
  | "llm_seo"
  | "website_funnel";

export type Decision = "scale" | "iterate" | "kill";

export type CampaignStatus = "proposed" | "running" | "measured" | "decided";

export type CampaignRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: CampaignStatus;
  persona: SellerPersona;
  channel: Channel;
  painHook: string;
  offerCta: string;
  messageAngle: string;
  hypothesis: string;
  targets: {
    cplUsd: number;
    demoBookRate: number;
    paidConversionRate: number;
  };
  results?: {
    spendUsd: number;
    impressions: number;
    clicks: number;
    leads: number;
    demosBooked: number;
    signups: number;
    paidConversions: number;
    activated7d: number;
    failReasonTag?: string;
    notes?: string;
  };
  score?: {
    cplUsd: number | null;
    ctr: number | null;
    demoBookRate: number | null;
    paidConversionRate: number | null;
    activationRate: number | null;
    hitTargets: boolean;
  };
  decision?: Decision;
  decisionReason?: string;
  demoSeed?: boolean;
};

export type PlaybookEntry = {
  updatedAt: string;
  winningPatterns: string[];
  losingPatterns: string[];
  channelRanks: Array<{ channel: Channel; hitRate: number; samples: number }>;
  personaRanks: Array<{ persona: SellerPersona; hitRate: number; samples: number }>;
  nextHypotheses: string[];
  campaignHitRate: number;
  measuredCount: number;
};

export type ActivationPlan = {
  sellerName: string;
  persona: SellerPersona;
  steps: Array<{ day: string; action: string; successSignal: string }>;
  riskFlags: string[];
  firstValueMetric: string;
};
