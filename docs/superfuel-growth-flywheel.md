# Superfuel Growth Flywheel — Research + Agent Features

## Research summary

Amazon seller acquisition fails when teams spray stale lists. Market practice (seller DBs, intent platforms, Helium/Jungle Scout acquisition history) converges on:

1. **Live seller intelligence**, not static CSVs (stale contacts, no revenue/intent filters).
2. **ICP before list building** — category, revenue band, FBA, marketplace, age, growth vs plateau.
3. **Intent prioritization** — 20%+ MoM growth, new ASIN bursts, review velocity, multi-marketplace expansion; plus first-party signals (pricing/demo/booking) and research signals (G2/competitor/LLM).
4. **Channel where sellers already learn** — YouTube/seller education (Helium 10), communities + webinars (Jungle Scout early), partnerships, LinkedIn/email for owner-operators; paid social only after message-market fit.
5. **Conversion is part of marketing** — CAC dies without onboarding → first measured win → retention/revenue.

## Flywheel

```
Base → Channel → Campaign → Intent → Onboarding → Activation → Revenue
         ↑__________________________________________________|
                    learn / kill / fix weakest stage
```

Any broken stage caps revenue. Diagnose conversion rates; fix the weakest link before scaling spend.

## Agent features added

| Engine | Capability |
| --- | --- |
| Base | ICP definition, prospect upsert, probable-seller + ICP scoring, ranked “most important” list, demo seller DB |
| Channel | Stage/intent + historical hit-rate channel router |
| Campaign | Pain-matched campaign for prospect×channel |
| Intent | Weighted, time-decayed intent events → score + next action |
| Convert | Lead stage advancement + activation journey planner |
| Health | Flywheel diagnosis with failure mode + feature backlog |

## Production feature backlog (next)

- Live seller DB connectors (ecommdb / SellerContacts / similar)
- Clay-style enrichment waterfall + email verification
- Website pixel / CRM webhooks → `record_intent_signal`
- G2 / Bombora / LLM-mention intent feeds
- Auto-pause channels when hit-rate collapses
