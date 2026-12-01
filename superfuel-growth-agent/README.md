# Superfuel Growth Agent

Self-improving marketing agent that grows **paying Amazon sellers** for Superfuel via a 5-stage flywheel:

1. Right **seller base** (scored DB)
2. Right **channel**
3. Right **campaign**
4. **Intent** detection
5. **Onboarding → activation → revenue**

## Quick commands

```bash
cd superfuel-growth-agent
npx @grok/agent-sdk@0.7.5 validate --dir .
npm run check

STATE=/tmp/superfuel-growth-state
npx @grok/agent-sdk@0.7.5 tool call seed_seller_base --dir . --state-root "$STATE" --input '{}'
npx @grok/agent-sdk@0.7.5 tool call rank_seller_base --dir . --state-root "$STATE" --input '{}'
npx @grok/agent-sdk@0.7.5 tool call diagnose_flywheel --dir . --state-root "$STATE" --input '{}'
```

## Core tools

| Tool | Stage |
| --- | --- |
| `define_icp` / `upsert_seller_prospect` / `seed_seller_base` / `rank_seller_base` | Base |
| `recommend_channels` | Channel |
| `match_campaign_for_prospect` / `propose_campaign` / `record_campaign_result` / `learn_from_results` | Campaign |
| `record_intent_signal` | Intent |
| `advance_lead_stage` / `plan_activation_journey` | Convert |
| `diagnose_flywheel` / `get_growth_dashboard` | Health |
