import type { CampaignRecord, Decision, PlaybookEntry } from "./types.js";

export function scoreCampaign(campaign: CampaignRecord): NonNullable<CampaignRecord["score"]> {
  const r = campaign.results;
  if (!r) {
    return {
      cplUsd: null,
      ctr: null,
      demoBookRate: null,
      paidConversionRate: null,
      activationRate: null,
      hitTargets: false,
    };
  }

  const cplUsd = r.leads > 0 ? r.spendUsd / r.leads : null;
  const ctr = r.impressions > 0 ? r.clicks / r.impressions : null;
  const demoBookRate = r.leads > 0 ? r.demosBooked / r.leads : null;
  const paidConversionRate = r.demosBooked > 0 ? r.paidConversions / r.demosBooked : null;
  const activationRate = r.paidConversions > 0 ? r.activated7d / r.paidConversions : null;

  const hitCpl = cplUsd !== null && cplUsd <= campaign.targets.cplUsd;
  const hitDemo =
    demoBookRate !== null && demoBookRate >= campaign.targets.demoBookRate;
  const hitPaid =
    paidConversionRate !== null &&
    paidConversionRate >= campaign.targets.paidConversionRate;

  // A campaign "hits" when CPL and at least one conversion-quality target clear.
  const hitTargets = Boolean(hitCpl && (hitDemo || hitPaid));

  return {
    cplUsd,
    ctr,
    demoBookRate,
    paidConversionRate,
    activationRate,
    hitTargets,
  };
}

export function suggestDecision(campaign: CampaignRecord): {
  decision: Decision;
  reason: string;
} {
  const score = campaign.score ?? scoreCampaign(campaign);
  const r = campaign.results;

  if (!r || r.leads < 5) {
    return {
      decision: "iterate",
      reason: "Too few leads to trust the signal — iterate creative/audience, keep measuring.",
    };
  }

  if (score.hitTargets) {
    return {
      decision: "scale",
      reason: "Hit CPL and conversion-quality targets — increase budget/volume on this pattern.",
    };
  }

  const badCpl =
    score.cplUsd !== null && score.cplUsd > campaign.targets.cplUsd * 1.5;
  const badDemo =
    score.demoBookRate !== null &&
    score.demoBookRate < campaign.targets.demoBookRate * 0.5;
  const badPaid =
    score.paidConversionRate !== null &&
    score.paidConversionRate < campaign.targets.paidConversionRate * 0.5;

  if (badCpl && (badDemo || badPaid)) {
    return {
      decision: "kill",
      reason:
        r.failReasonTag
          ? `Missed targets hard (tag: ${r.failReasonTag}). Kill and reuse only the learnings.`
          : "Missed CPL and conversion quality hard — kill this channel×hook combo for now.",
    };
  }

  return {
    decision: "iterate",
    reason:
      "Partial miss — change one lever (hook, audience, offer, or creative), keep the rest fixed.",
  };
}

export function buildPlaybook(campaigns: CampaignRecord[]): PlaybookEntry {
  const measured = campaigns.filter((c) => c.status === "measured" || c.status === "decided");
  const decided = measured.map((c) => {
    const score = c.score ?? scoreCampaign(c);
    const decision = c.decision ?? suggestDecision({ ...c, score }).decision;
    return { ...c, score, decision };
  });

  const winners = decided.filter((c) => c.decision === "scale" || c.score.hitTargets);
  const losers = decided.filter((c) => c.decision === "kill" || !c.score.hitTargets);

  const channelStats = new Map<string, { hits: number; n: number }>();
  const personaStats = new Map<string, { hits: number; n: number }>();

  for (const c of decided) {
    const ch = channelStats.get(c.channel) ?? { hits: 0, n: 0 };
    ch.n += 1;
    if (c.score.hitTargets) ch.hits += 1;
    channelStats.set(c.channel, ch);

    const pe = personaStats.get(c.persona) ?? { hits: 0, n: 0 };
    pe.n += 1;
    if (c.score.hitTargets) pe.hits += 1;
    personaStats.set(c.persona, pe);
  }

  const channelRanks = [...channelStats.entries()]
    .map(([channel, s]) => ({
      channel: channel as PlaybookEntry["channelRanks"][number]["channel"],
      hitRate: s.n ? s.hits / s.n : 0,
      samples: s.n,
    }))
    .sort((a, b) => b.hitRate - a.hitRate || b.samples - a.samples);

  const personaRanks = [...personaStats.entries()]
    .map(([persona, s]) => ({
      persona: persona as PlaybookEntry["personaRanks"][number]["persona"],
      hitRate: s.n ? s.hits / s.n : 0,
      samples: s.n,
    }))
    .sort((a, b) => b.hitRate - a.hitRate || b.samples - a.samples);

  const winningPatterns = winners.slice(0, 8).map((c) => {
    return `${c.persona} × ${c.channel} × "${c.painHook}" → hitTargets=${c.score.hitTargets} (CPL ${c.score.cplUsd?.toFixed(1) ?? "n/a"})`;
  });

  const losingPatterns = losers.slice(0, 8).map((c) => {
    const tag = c.results?.failReasonTag ? ` [${c.results.failReasonTag}]` : "";
    return `${c.persona} × ${c.channel} × "${c.painHook}"${tag}`;
  });

  const topChannel = channelRanks[0]?.channel;
  const topPersona = personaRanks[0]?.persona;
  const nextHypotheses = [
    topChannel && topPersona
      ? `Double down: ${topPersona} on ${topChannel} with the winning pain hook; raise volume 2× with same targets.`
      : "Run 3 pain-hook variants for owner_run_brand on linkedin_outreach and reddit.",
    "Test plan-first CTA ('see 30-day plan before changes') vs generic demo CTA on website_funnel.",
    "Partner referral: PPC freelancers handing off ASINs that need listing+image+price loop, not ads-only.",
    "LLM SEO page answering: 'AI agent that measures Amazon listing and ad changes'.",
  ];

  return {
    updatedAt: new Date().toISOString(),
    winningPatterns,
    losingPatterns,
    channelRanks,
    personaRanks,
    nextHypotheses,
    campaignHitRate: decided.length
      ? decided.filter((c) => c.score.hitTargets).length / decided.length
      : 0,
    measuredCount: decided.length,
  };
}
