import type { SellerPersona } from "./types.js";

export type PainCard = {
  id: string;
  title: string;
  sellerWords: string;
  rootCause: string;
  superfuelOffer: string;
  pitchLine: string;
  bestPersonas: SellerPersona[];
  proofAngles: string[];
};

export const SELLER_NORTH_STAR =
  "GMV/day (average) rising month-over-month via more high-order 'prime' catalogs/products.";

export const SUCCESS_EXPECTATION =
  "Increase the share of launched catalogs/products that become prime order-generators (target mindset: 2x winners), without proportionally increasing failed R&D spend.";

export const SCOPE_BOUNDARY =
  "Out of scope for acquisition pitch: telling sellers exactly which SKU to manufacture (full demand prediction). In scope: post-listing growth — listing, images, price, ads measured daily so more listed products enter the order flywheel.";

export const PAIN_CARDS: PainCard[] = [
  {
    id: "low_prime_hit_rate",
    title: "Too few launches become winners",
    sellerWords:
      "I put ~10 new designs a month; only ~2 reach the level of my top catalogs. The rest burned money and labour.",
    rootCause:
      "Launch volume without a measured post-listing operating system. Cold-start flywheel (views → CTR → conversion → quality) never kicks.",
    superfuelOffer:
      "An agent that works listing, images, price, and ads every day, measures each change, and reverses what hurts — so more listed products become high-order generators.",
    pitchLine:
      "You launch 10. Only 2 win. Superfuel helps more of your listed products become order machines — with measured changes and guardrails.",
    bestPersonas: ["owner_run_brand", "manufacturer", "small_seller", "high_drr_seller"],
    proofAngles: [
      "Case cards with +36% to +126% monthly sales lifts",
      "Change log: observed → did → measured result",
      "Safe start on low-risk products with price/ad limits",
    ],
  },
  {
    id: "catalogs_die_before_20",
    title: "Catalogs die before the flywheel starts",
    sellerWords:
      "Many catalogs get killed before ~20 orders because they never get views. Ranker won't push what hasn't performed.",
    rootCause:
      "Early O/V, CTR, O/C, and quality signals (e.g. first rating) are weak; sellers spray ads and cut price without knowing the right numbers.",
    superfuelOffer:
      "Measured micro-tests on ads, creative, and price inside seller-set limits to push cold-start metrics instead of blind spend.",
    pitchLine:
      "Most catalogs die before 20 orders. Superfuel runs measured tests to kick the flywheel — and undoes moves that hurt sales.",
    bestPersonas: ["owner_run_brand", "wholesaler", "small_seller"],
    proofAngles: [
      "Agent spotted and fixed its own ad mistake",
      "Stopped ads on OOS / duplicate shopper waste",
      "Image tests that answered buyer questions",
    ],
  },
  {
    id: "ads_without_numbers",
    title: "Ads and price cuts without the right numbers",
    sellerWords:
      "I know I should advertise and maybe drop price — I don't know the right bid, ACoS, or discount that actually helps.",
    rootCause:
      "Fragmented tools (research OR ads OR humans) without a closed loop across listing + image + price + ads.",
    superfuelOffer:
      "One agent owns the loop across levers, with ACoS/price limits and outcome ownership.",
    pitchLine:
      "Stop guessing bids and discounts. Superfuel adjusts ads and price inside your limits and keeps only what lifts sales.",
    bestPersonas: ["owner_run_brand", "agency", "high_drr_seller"],
    proofAngles: [
      "Profit-aware bids",
      "ACoS and price range guardrails",
      "Results-over-approvals daily execution",
    ],
  },
  {
    id: "no_ops_bandwidth",
    title: "No bandwidth for daily Amazon ops",
    sellerWords:
      "I make the product. I can't live in Seller Central every day tweaking listings and ads.",
    rootCause:
      "Owner-run brands lack a full Amazon team; agencies are expensive and slow to micro-test.",
    superfuelOffer:
      "You make the product. Superfuel does the Amazon work every day and owns the result.",
    pitchLine:
      "You make the product. Superfuel runs Amazon work daily — see the 30-day plan before anything changes.",
    bestPersonas: ["owner_run_brand", "manufacturer", "small_seller"],
    proofAngles: [
      "Plan-first onboarding",
      "Keep agency/tools while testing a few ASINs",
      "Weekly short updates",
    ],
  },
];

export const CHANNEL_WHERE_SELLERS_ARE: Array<{
  channel: string;
  why: string;
  explorationNote: string;
}> = [
  {
    channel: "reddit",
    why: "FBA / Amazon seller communities share pain in plain language.",
    explorationNote: "Lead with measured proof; avoid spammy promo tone.",
  },
  {
    channel: "linkedin_outreach",
    why: "Owner-run brand founders and operators are reachable with warm + cold sequences.",
    explorationNote: "Persona + pain hook personalization; track reply→demo.",
  },
  {
    channel: "email_outreach",
    why: "Scalable for lists from partners, events, and scraped public seller signals.",
    explorationNote: "Subject = pain; body = one proof; CTA = plan preview / 30-min.",
  },
  {
    channel: "paid_search",
    why: "Intent around Amazon listing/PPC/AI tools.",
    explorationNote: "Compete on outcome keywords, not generic 'AI agent'.",
  },
  {
    channel: "partnership",
    why: "Photographers, 3PLs, PPC freelancers, accountants share ICP without owning full ops.",
    explorationNote: "Co-sell / referral with clear activation handoff.",
  },
  {
    channel: "llm_seo",
    why: "Sellers ask ChatGPT/Claude what tool runs Amazon for them.",
    explorationNote: "Earn citations via clear public proof and docs.",
  },
  {
    channel: "website_funnel",
    why: "Every channel lands here; plan-first CTA reduces trust friction.",
    explorationNote: "Optimize signup email + demo booking continuously.",
  },
  {
    channel: "content_blog",
    why: "Educate on flywheel metrics and case studies.",
    explorationNote: "Each post ends with one measurable CTA.",
  },
  {
    channel: "newsletter",
    why: "Repeat touch with proof over time.",
    explorationNote: "One win story + one experiment ask per send.",
  },
  {
    channel: "event",
    why: "Seller conferences concentrate high-intent operators.",
    explorationNote: "Book demos on-site; tag fail reasons after.",
  },
  {
    channel: "paid_social",
    why: "Broad reach for creative tests of pain hooks.",
    explorationNote: "Kill fast on CPL; promote winners to search/outreach.",
  },
];

export const DEFAULT_TARGETS = {
  cplUsd: 80,
  demoBookRate: 0.15,
  paidConversionRate: 0.25,
};
