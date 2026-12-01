import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listProspects, seedSellerBaseIfEmpty } from "../lib/flywheel-store.js";

export default defineTool({
  description: prompt`
    Seed a demo seller-base database (scored prospects) when empty so the
    targeting flywheel can be demonstrated without a live data vendor yet.
  `,
  effect: "write",
  inputSchema: z.object({}),
  dryRunResult: () => ({ dryRun: true, seeded: false }),
  async execute(_input, ctx) {
    const result = await seedSellerBaseIfEmpty(ctx.host.kv);
    const prospects = await listProspects(ctx.host.kv);
    return {
      ...result,
      top: prospects.slice(0, 5).map((p) => ({
        id: p.id,
        brandName: p.brandName,
        probableSellerScore: p.probableSellerScore,
        icpFitScore: p.icpFitScore,
        priorityScore: p.priorityScore,
      })),
      researchNote:
        "Production should connect live seller DBs (ecommdb, SellerContacts, Clay enrichment) — never rely on one-shot static CSVs.",
    };
  },
});
