---
description: Use when designing Superfuel acquisition experiments, seller-base targeting, intent detection, or diagnosing a broken growth flywheel stage.
---

# Growth OS — 5-stage flywheel

1. **Base:** `define_icp` → `upsert_seller_prospect` / `seed_seller_base` → `rank_seller_base` (require probableSellerScore + icpFitScore thresholds).
2. **Channel:** `recommend_channels` using stage + intent + historical hit-rates.
3. **Campaign:** `match_campaign_for_prospect` or `propose_campaign` with pain cards — never feature-first ads.
4. **Intent:** `record_intent_signal` on pricing/demo/reply/booking/competitor/ASIN-burst events; act when hot/buying.
5. **Convert:** `advance_lead_stage` + `plan_activation_journey` through onboarding → activation → paying.

When results disappoint, call `diagnose_flywheel` and fix the weakest stage first.

## Seller-base signals (probable ecom seller)

Amazon store URL, Brand Registry, FBA, ASIN count, revenue band, review velocity, founder/owner title, website.

## Intent signals (examples)

First-party: pricing page, demo CTA, booking, signup, return visit, outreach reply.  
Marketplace proxy: new ASIN burst, ad spend surge, review velocity, marketplace expansion.  
Research: competitor compare, LLM brand ask, partner referral click.
