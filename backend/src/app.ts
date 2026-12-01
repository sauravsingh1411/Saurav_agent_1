import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  addChannel,
  advanceStage,
  dbMode,
  designNextCampaign,
  funnelStats,
  getSnapshot,
  improveSellerBase,
  recordIntent,
  resetDemo,
  setChannelRecommendation,
  upsertSeller,
} from "./store.js";
import type { ChannelRec, LeadStage } from "./types.js";

export const app = new Hono().basePath("/api");

app.use("*", cors());

app.get("/health", (c) => c.json({ ok: true, mode: dbMode() }));

app.get("/dashboard", async (c) => {
  const snap = await getSnapshot();
  const ranked = [...snap.sellers].sort((a, b) => b.priorityScore - a.priorityScore);
  const targetable = ranked.filter(
    (s) => s.probableSellerScore >= 60 && s.icpFitScore >= 50 && s.leadStage !== "disqualified",
  );
  const covered = targetable.filter((s) =>
    ["reached", "engaged", "intent", "onboarding", "activated", "paying"].includes(s.leadStage),
  );
  const measured = snap.campaigns.filter((x) => x.status === "decided" || x.leads > 0);
  const hitRate = measured.length
    ? measured.filter((x) => x.hitTargets).length / measured.length
    : 0;

  return c.json({
    mode: snap.mode,
    icp: snap.icp,
    kpis: {
      baseSize: snap.sellers.length,
      targetable: targetable.length,
      alreadyTargeted: covered.length,
      coveragePct: targetable.length ? covered.length / targetable.length : 0,
      campaignHitRate: hitRate,
      payingSellers: snap.sellers.filter((s) => s.leadStage === "paying").length,
      hotIntent: snap.sellers.filter((s) => s.intentScore >= 40).length,
    },
    sellers: ranked,
    channels: snap.channels,
    campaigns: snap.campaigns,
    intentEvents: snap.intentEvents,
    funnel: funnelStats(snap.sellers),
  });
});

app.post("/demo/reset", async (c) => c.json(await resetDemo()));
app.post("/sellers/improve", async (c) => c.json(await improveSellerBase()));
app.post("/sellers", async (c) => {
  const body = await c.req.json();
  return c.json(await upsertSeller(body));
});
app.post("/channels", async (c) => {
  const body = await c.req.json();
  return c.json(await addChannel(body));
});
app.post("/channels/:id/recommend", async (c) => {
  const body = await c.req.json<{ recommendation: ChannelRec }>();
  const updated = await setChannelRecommendation(c.req.param("id"), body.recommendation);
  if (!updated) return c.json({ error: "not found" }, 404);
  return c.json(updated);
});
app.post("/campaigns/design-next", async (c) => c.json(await designNextCampaign()));
app.post("/intent", async (c) => {
  const body = await c.req.json();
  return c.json(await recordIntent(body));
});
app.post("/sellers/:id/stage", async (c) => {
  const body = await c.req.json<{ toStage: LeadStage; reason: string }>();
  const seller = await advanceStage(c.req.param("id"), body.toStage, body.reason);
  if (!seller) return c.json({ error: "not found" }, 404);
  return c.json(seller);
});

export default app;
