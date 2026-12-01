import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { getProspect, rescoreProspect, saveProspect } from "../lib/flywheel-store.js";
import type { LeadStage } from "../lib/flywheel-types.js";

const ORDER: LeadStage[] = [
  "prospect",
  "reached",
  "engaged",
  "intent",
  "onboarding",
  "activated",
  "paying",
];

export default defineTool({
  description: prompt`
    Move a prospect through intent → onboarding → activation → revenue stages
    of the flywheel when a conversion milestone happens.
  `,
  effect: "write",
  inputSchema: z.object({
    prospectId: z.string().min(3),
    toStage: z.enum([
      "prospect",
      "reached",
      "engaged",
      "intent",
      "onboarding",
      "activated",
      "paying",
      "churned",
      "disqualified",
    ]),
    reason: z.string().min(3),
  }),
  dryRunResult: ({ prospectId, toStage }) => ({ dryRun: true, prospectId, toStage }),
  async execute({ prospectId, toStage, reason }, ctx) {
    const prospect = await getProspect(ctx.host.kv, prospectId);
    if (!prospect) {
      return { ok: false as const, error: `Unknown prospectId: ${prospectId}` };
    }

    const fromIdx = ORDER.indexOf(prospect.leadStage);
    const toIdx = ORDER.indexOf(toStage as (typeof ORDER)[number]);
    const warning =
      toIdx >= 0 && fromIdx >= 0 && toIdx > fromIdx + 1
        ? "Skipped intermediate stage — ensure activation evidence exists."
        : null;

    const updated = await rescoreProspect(
      ctx.host.kv,
      await saveProspect(ctx.host.kv, {
        ...prospect,
        leadStage: toStage,
        updatedAt: new Date().toISOString(),
        notes: [prospect.notes, `stage→${toStage}: ${reason}`].filter(Boolean).join(" | "),
      }),
    );

    const guidance: Record<string, string> = {
      onboarding: "Call plan_activation_journey and track time-to-first measured win.",
      activated: "Protect retention with weekly change logs; expand winning ASINs only.",
      paying: "North-star event. Feed succeed pattern into learn_from_results.",
      churned: "Tag fail reason and push into playbook losingPatterns.",
      disqualified: "Exclude from rank_seller_base outbound.",
    };

    return {
      ok: true as const,
      prospect: {
        id: updated.id,
        brandName: updated.brandName,
        leadStage: updated.leadStage,
        priorityScore: updated.priorityScore,
      },
      warning,
      guidance: guidance[toStage] ?? "Continue measuring channel×campaign performance.",
    };
  },
});
