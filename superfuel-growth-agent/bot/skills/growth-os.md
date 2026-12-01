---
description: Use when designing Superfuel acquisition experiments, metric scorecards, or self-improvement loops for marketing campaigns.
---

# Growth OS checklist

1. Call `list_seller_pains` and pick one pain card that matches the persona.
2. Call `get_growth_dashboard` (or `seed_demo_history` + `learn_from_results` if empty).
3. Propose only campaigns that do **not** copy a losing pattern unless one lever changes.
4. Set targets before spend: CPL, demo-book rate, paid conversion rate.
5. After results, call `record_campaign_result` with a failReasonTag when it missed.
6. Call `learn_from_results` and use `nextHypotheses` for the next `propose_campaign`.
7. For every paid conversion narrative, attach `plan_activation_journey` so CAC converts to activated revenue.

## Metric reminder

- **Inputs:** spend, outreach volume, publish cadence, list size
- **Outputs:** CTR/reply, CPL, demos, paid conversions, 7-day activation
- **Learning KPI:** campaign hit-rate MoM
