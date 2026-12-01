# Superfuel Growth Agent

Self-improving marketing agent that helps Superfuel AI acquire **paying Amazon sellers**.

## What it does

1. Grounds pitches in seller pain (prime-catalog / high-order product gap)
2. Proposes channel × persona campaigns with explicit targets
3. Records funnel metrics and scores hit/miss
4. Learns succeed vs fail into a durable playbook
5. Plans activation so CAC becomes time-to-value

## Quick commands

```bash
cd superfuel-growth-agent
npx @grok/agent-sdk@0.7.5 validate --dir .
npx @grok/agent-sdk@0.7.5 info --dir . --json
npm run check

# Shared state so tool calls persist across invocations
STATE=/tmp/superfuel-growth-state
npx @grok/agent-sdk@0.7.5 tool call list_seller_pains --dir . --state-root "$STATE" --input '{"persona":"owner_run_brand"}'
npx @grok/agent-sdk@0.7.5 tool call seed_demo_history --dir . --state-root "$STATE" --input '{}'
npx @grok/agent-sdk@0.7.5 tool call learn_from_results --dir . --state-root "$STATE" --input '{}'
```

Local playground (needs Cursor credential):

```bash
npx @grok/agent-sdk@0.7.5 dev
```

## Tools

| Tool | Role |
| --- | --- |
| `list_seller_pains` | ICP pain cards + channels |
| `propose_campaign` | Store experiment hypothesis |
| `record_campaign_result` | Score metrics → scale/iterate/kill |
| `learn_from_results` | Update playbook |
| `get_growth_dashboard` | KPI snapshot |
| `seed_demo_history` | Demo succeed/fail data |
| `plan_activation_journey` | Post-signup TTV plan |
