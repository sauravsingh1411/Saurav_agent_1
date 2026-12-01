"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Tab = "base" | "channels" | "campaigns" | "intent" | "conversion";

type DashboardData = {
  mode: string;
  icp: { name: string; notes: string; marketplaces: string[]; categories: string[] };
  kpis: {
    baseSize: number;
    targetable: number;
    alreadyTargeted: number;
    coveragePct: number;
    campaignHitRate: number;
    payingSellers: number;
    hotIntent: number;
  };
  sellers: Array<{
    id: string;
    brandName: string;
    category: string;
    marketplace: string;
    fulfillment: string;
    estimatedMonthlyRevenueUsd: number;
    growthMomPct: number;
    probableSellerScore: number;
    icpFitScore: number;
    priorityScore: number;
    intentScore: number;
    leadStage: string;
    asinCount: number;
    brandRegistry: boolean;
    notes?: string;
  }>;
  channels: Array<{
    id: string;
    name: string;
    status: string;
    trendNote: string;
    hitRate: number;
    spendUsd: number;
    leads: number;
    recommendation: string;
  }>;
  campaigns: Array<{
    id: string;
    name: string;
    channelId: string;
    painHook: string;
    offerCta: string;
    status: string;
    decision?: string;
    spendUsd: number;
    leads: number;
    demosBooked: number;
    paidConversions: number;
    activated7d: number;
    cplUsd?: number;
    demoRate?: number;
    paidRate?: number;
    hitTargets: boolean;
    failReason?: string;
    hypothesis: string;
  }>;
  intentEvents: Array<{
    id: string;
    sellerId: string;
    eventType: string;
    weight: number;
    evidence: string;
    occurredAt: string;
  }>;
  funnel: {
    counts: Record<string, number>;
    cumulative: Array<{ stage: string; count: number; cumulative: number }>;
  };
};

const TABS: Array<{ id: Tab; label: string; blurb: string }> = [
  { id: "base", label: "Seller Base", blurb: "Identify & self-improve the ICP universe" },
  { id: "channels", label: "Channels", blurb: "Where sellers are — push or cut" },
  { id: "campaigns", label: "Campaigns", blurb: "Pain-led experiments + next designs" },
  { id: "intent", label: "Intent", blurb: "Detect actions & convert exercises" },
  { id: "conversion", label: "Conversion", blurb: "Onboarding → activation → revenue" },
];

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

function money(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function badge(rec: string) {
  if (rec === "push" || rec === "scale") return "bg-emerald-100 text-emerald-900";
  if (rec === "cut" || rec === "kill") return "bg-rose-100 text-rose-900";
  if (rec === "explore" || rec === "iterate") return "bg-amber-100 text-amber-950";
  return "bg-slate-100 text-slate-800";
}

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>("base");
  const [data, setData] = useState<DashboardData | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [channelName, setChannelName] = useState("");
  const [intentSeller, setIntentSeller] = useState("");
  const [intentType, setIntentType] = useState("demo_cta_click");

  const load = useCallback(async () => {
    const res = await fetch("/api/dashboard");
    const json = (await res.json()) as DashboardData;
    setData(json);
    if (!intentSeller && json.sellers[0]) setIntentSeller(json.sellers[0].id);
  }, [intentSeller]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(path: string, body?: unknown) {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      setToast(json.message || json.hypothesis || json.name || "Updated");
      await load();
    } finally {
      setBusy(false);
    }
  }

  const sellerName = useMemo(() => {
    const map = new Map(data?.sellers.map((s) => [s.id, s.brandName]));
    return (id: string) => map.get(id) ?? id;
  }, [data]);

  if (!data) {
    return (
      <div className="min-h-screen grid place-items-center text-[var(--muted)]">
        Loading growth OS…
      </div>
    );
  }

  return (
    <div className="min-h-screen min-w-[1100px] px-8 py-7">
      <header className="rise mb-7 flex items-end justify-between gap-6">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[var(--muted)]">
            <span className="live-dot" />
            Superfuel Growth OS · DB mode: <strong className="text-[var(--ink)]">{data.mode}</strong>
          </div>
          <h1 className="font-display text-4xl tracking-tight text-[var(--ink)]">
            Self-improving seller acquisition
          </h1>
          <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[var(--muted)]">
            Base → channel → campaign → intent → onboarding → activation → revenue.
            Fix the weakest stage before scaling spend.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            disabled={busy}
            onClick={() => run("/api/demo/reset")}
            className="rounded-md border border-[var(--line)] bg-white/70 px-4 py-2 text-sm hover:bg-white"
          >
            Reset demo data
          </button>
        </div>
      </header>

      <section className="rise mb-6 grid grid-cols-6 gap-3">
        {[
          ["Base size", data.kpis.baseSize],
          ["Targetable", data.kpis.targetable],
          ["Already targeted", data.kpis.alreadyTargeted],
          ["Coverage", pct(data.kpis.coveragePct)],
          ["Campaign hit-rate", pct(data.kpis.campaignHitRate)],
          ["Paying sellers", data.kpis.payingSellers],
        ].map(([label, value]) => (
          <div key={String(label)} className="panel rounded-xl px-4 py-3">
            <div className="text-xs uppercase tracking-[0.08em] text-[var(--muted)]">{label}</div>
            <div className="metric mt-1 font-display text-2xl">{value}</div>
          </div>
        ))}
      </section>

      <nav className="mb-5 flex gap-2 border-b border-[var(--line)] pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-left transition ${
              tab === t.id
                ? "bg-[var(--accent)] text-white shadow-sm"
                : "bg-white/50 text-[var(--ink)] hover:bg-white"
            }`}
          >
            <div className="text-sm font-semibold">{t.label}</div>
            <div className={`text-[11px] ${tab === t.id ? "text-white/80" : "text-[var(--muted)]"}`}>
              {t.blurb}
            </div>
          </button>
        ))}
      </nav>

      {toast && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-950">
          {toast}
        </div>
      )}

      {tab === "base" && (
        <div className="rise grid grid-cols-[1.1fr_1.4fr] gap-5">
          <div className="panel rounded-2xl p-5">
            <h2 className="font-display text-2xl">ICP & coverage</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{data.icp.name}</p>
            <p className="mt-3 text-sm leading-relaxed">{data.icp.notes}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.icp.marketplaces.map((m) => (
                <span key={m} className="rounded-full bg-emerald-50 px-3 py-1 text-xs">
                  {m}
                </span>
              ))}
              {data.icp.categories.slice(0, 6).map((c) => (
                <span key={c} className="rounded-full bg-orange-50 px-3 py-1 text-xs">
                  {c}
                </span>
              ))}
            </div>
            <div className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between">
                <span>Where present</span>
                <span className="text-[var(--muted)]">Amazon US · LinkedIn · communities · partners</span>
              </div>
              <div className="flex justify-between">
                <span>Targeted already</span>
                <span className="metric font-semibold">
                  {data.kpis.alreadyTargeted}/{data.kpis.targetable} ({pct(data.kpis.coveragePct)})
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-emerald-50">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: pct(data.kpis.coveragePct) }}
                />
              </div>
            </div>
            <button
              disabled={busy}
              onClick={() => run("/api/sellers/improve")}
              className="mt-6 rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white"
            >
              Self-improve seller base
            </button>
          </div>
          <div className="panel rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-2xl">Most important list</h2>
              <span className="text-xs text-[var(--muted)]">probable × ICP × intent × growth</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-sm">
                <thead className="bg-black/[0.03] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-3 py-2">Brand</th>
                    <th className="px-3 py-2">Priority</th>
                    <th className="px-3 py-2">Seller?</th>
                    <th className="px-3 py-2">ICP</th>
                    <th className="px-3 py-2">Stage</th>
                    <th className="px-3 py-2">Rev / MoM</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sellers.map((s) => (
                    <tr key={s.id} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2">
                        <div className="font-medium">{s.brandName}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {s.category} · {s.fulfillment}
                          {s.brandRegistry ? " · Registry" : ""}
                        </div>
                      </td>
                      <td className="metric px-3 py-2 font-semibold">{s.priorityScore}</td>
                      <td className="metric px-3 py-2">{s.probableSellerScore}</td>
                      <td className="metric px-3 py-2">{s.icpFitScore}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${badge(s.leadStage)}`}>
                          {s.leadStage}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {money(s.estimatedMonthlyRevenueUsd)} · {s.growthMomPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "channels" && (
        <div className="rise grid grid-cols-[1.4fr_0.8fr] gap-5">
          <div className="panel rounded-2xl p-5">
            <h2 className="font-display text-2xl">Available channels</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Push where hit-rate works against the seller base; cut failing channels.
            </p>
            <div className="mt-4 space-y-3">
              {data.channels.map((ch) => (
                <div key={ch.id} className="rounded-xl border border-[var(--line)] bg-white/60 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{ch.name}</h3>
                        <span className={`rounded-full px-2 py-0.5 text-xs ${badge(ch.recommendation)}`}>
                          {ch.recommendation}
                        </span>
                        <span className="text-xs text-[var(--muted)]">{ch.status}</span>
                      </div>
                      <p className="mt-1 text-sm text-[var(--muted)]">{ch.trendNote}</p>
                      <div className="mt-2 flex gap-4 text-xs">
                        <span>Hit-rate <strong className="metric">{pct(ch.hitRate)}</strong></span>
                        <span>Spend <strong className="metric">{money(ch.spendUsd)}</strong></span>
                        <span>Leads <strong className="metric">{ch.leads}</strong></span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {(["push", "hold", "cut", "explore"] as const).map((rec) => (
                        <button
                          key={rec}
                          disabled={busy}
                          onClick={() =>
                            run(`/api/channels/${ch.id}/recommend`, { recommendation: rec })
                          }
                          className="rounded-md border border-[var(--line)] px-2.5 py-1 text-xs hover:bg-white"
                        >
                          {rec}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="panel rounded-2xl p-5">
            <h2 className="font-display text-2xl">Add channel</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Market-trend suggestions: LLM SEO, seller podcasts, WhatsApp communities, agency co-sell.
            </p>
            <input
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder="e.g. Seller podcast sponsorships"
              className="mt-4 w-full rounded-lg border border-[var(--line)] bg-white/80 px-3 py-2 text-sm"
            />
            <button
              disabled={busy || !channelName.trim()}
              onClick={() => {
                void run("/api/channels", {
                  name: channelName.trim(),
                  trendNote: "Manual add — score after first experiment.",
                });
                setChannelName("");
              }}
              className="mt-3 w-full rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white"
            >
              Add channel
            </button>
            <div className="mt-6 rounded-xl bg-[var(--accent)]/5 p-4 text-sm">
              <div className="font-semibold text-[var(--accent)]">Trend suggestions</div>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--muted)]">
                <li>LLM answer engines (ChatGPT / Claude citations)</li>
                <li>PPC freelancer partner network</li>
                <li>YouTube seller-education placements</li>
                <li>Amazon agency co-pilot positioning</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === "campaigns" && (
        <div className="rise">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl">Campaign lab</h2>
              <p className="text-sm text-[var(--muted)]">
                Key inputs: spend / impressions. Key outputs: CPL, demo rate, paid conversion.
              </p>
            </div>
            <button
              disabled={busy}
              onClick={() => run("/api/campaigns/design-next")}
              className="rounded-md bg-[var(--accent-2)] px-4 py-2.5 text-sm font-medium text-white"
            >
              Self-design next campaign
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {data.campaigns.map((c) => (
              <div key={c.id} className="panel rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{c.name}</h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">{c.painHook}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${badge(c.decision || c.status)}`}
                  >
                    {c.decision || c.status}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed">{c.hypothesis}</p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-black/[0.03] p-2">
                    <div className="text-[var(--muted)]">Spend</div>
                    <div className="metric font-semibold">{money(c.spendUsd)}</div>
                  </div>
                  <div className="rounded-lg bg-black/[0.03] p-2">
                    <div className="text-[var(--muted)]">CPL</div>
                    <div className="metric font-semibold">
                      {c.cplUsd == null ? "—" : money(c.cplUsd)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/[0.03] p-2">
                    <div className="text-[var(--muted)]">Demo rate</div>
                    <div className="metric font-semibold">
                      {c.demoRate == null ? "—" : pct(c.demoRate)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/[0.03] p-2">
                    <div className="text-[var(--muted)]">Paid</div>
                    <div className="metric font-semibold">{c.paidConversions}</div>
                  </div>
                </div>
                {c.failReason && (
                  <div className="mt-3 text-xs text-rose-700">Fail tag: {c.failReason}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "intent" && (
        <div className="rise grid grid-cols-[0.9fr_1.3fr] gap-5">
          <div className="panel rounded-2xl p-5">
            <h2 className="font-display text-2xl">Convert exercise</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Log an intent action, then route hot leads into onboarding.
            </p>
            <label className="mt-4 block text-xs uppercase tracking-wide text-[var(--muted)]">
              Seller
            </label>
            <select
              value={intentSeller}
              onChange={(e) => setIntentSeller(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
            >
              {data.sellers
                .filter((s) => s.leadStage !== "disqualified")
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.brandName} · intent {s.intentScore}
                  </option>
                ))}
            </select>
            <label className="mt-4 block text-xs uppercase tracking-wide text-[var(--muted)]">
              Intent signal
            </label>
            <select
              value={intentType}
              onChange={(e) => setIntentType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
            >
              {[
                "pricing_page_view",
                "demo_cta_click",
                "reply_to_outreach",
                "booking_completed",
                "competitor_compare",
                "signup_completed",
                "new_asin_burst",
              ].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              disabled={busy}
              onClick={() =>
                run("/api/intent", {
                  sellerId: intentSeller,
                  eventType: intentType,
                  evidence: `Demo UI captured ${intentType}`,
                  source: "manual",
                })
              }
              className="mt-4 w-full rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white"
            >
              Record intent
            </button>
            <button
              disabled={busy}
              onClick={() =>
                run(`/api/sellers/${intentSeller}/stage`, {
                  toStage: "onboarding",
                  reason: "Intent exercise → start activation",
                })
              }
              className="mt-2 w-full rounded-md border border-[var(--line)] bg-white px-4 py-2.5 text-sm"
            >
              Convert selected → onboarding
            </button>
            <div className="mt-5 text-sm text-[var(--muted)]">
              Hot intent sellers: <strong className="text-[var(--ink)]">{data.kpis.hotIntent}</strong>
            </div>
          </div>
          <div className="panel rounded-2xl p-5">
            <h2 className="font-display text-2xl">Intent stream</h2>
            <div className="mt-4 space-y-3">
              {data.intentEvents.map((e) => (
                <div key={e.id} className="rounded-xl border border-[var(--line)] bg-white/50 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium">{sellerName(e.sellerId)}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {new Date(e.occurredAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
                    </div>
                  </div>
                  <div className="mt-1 text-sm">
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs">{e.eventType}</span>
                    <span className="ml-2 text-[var(--muted)]">weight {e.weight}</span>
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted)]">{e.evidence}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "conversion" && (
        <div className="rise grid grid-cols-[1.2fr_1fr] gap-5">
          <div className="panel rounded-2xl p-5">
            <h2 className="font-display text-2xl">Revenue funnel</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Onboarding → activation → paying. Cumulative view of seller stages.
            </p>
            <div className="mt-6 space-y-3">
              {data.funnel.cumulative.map((row) => {
                const max = data.funnel.cumulative[0]?.cumulative || 1;
                return (
                  <div key={row.stage}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="capitalize">{row.stage}</span>
                      <span className="metric text-[var(--muted)]">
                        now {row.count} · cum {row.cumulative}
                      </span>
                    </div>
                    <div className="h-8 overflow-hidden rounded-lg bg-black/[0.04]">
                      <div
                        className="flex h-full items-center rounded-lg bg-gradient-to-r from-[var(--accent)] to-[#2f9e6d] px-3 text-xs font-medium text-white"
                        style={{ width: `${Math.max(8, (row.cumulative / max) * 100)}%` }}
                      >
                        {pct(row.cumulative / max)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="panel rounded-2xl p-5">
            <h2 className="font-display text-2xl">Stage board</h2>
            <div className="mt-4 space-y-2">
              {data.sellers
                .filter((s) =>
                  ["intent", "onboarding", "activated", "paying"].includes(s.leadStage),
                )
                .map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-white/60 px-3 py-2"
                  >
                    <div>
                      <div className="font-medium">{s.brandName}</div>
                      <div className="text-xs text-[var(--muted)]">intent {s.intentScore}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${badge(s.leadStage)}`}>
                        {s.leadStage}
                      </span>
                      {s.leadStage === "onboarding" && (
                        <button
                          className="text-xs underline"
                          onClick={() =>
                            run(`/api/sellers/${s.id}/stage`, {
                              toStage: "activated",
                              reason: "First measured win",
                            })
                          }
                        >
                          Mark activated
                        </button>
                      )}
                      {s.leadStage === "activated" && (
                        <button
                          className="text-xs underline"
                          onClick={() =>
                            run(`/api/sellers/${s.id}/stage`, {
                              toStage: "paying",
                              reason: "Converted to paid",
                            })
                          }
                        >
                          Mark paying
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
            <div className="mt-6 rounded-xl border border-dashed border-[var(--line)] p-4 text-sm text-[var(--muted)]">
              Demo tip: use Intent tab to create hot leads, convert to onboarding, then advance here
              to activation and revenue.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
