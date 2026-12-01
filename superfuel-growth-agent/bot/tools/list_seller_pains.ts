import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  CHANNEL_WHERE_SELLERS_ARE,
  PAIN_CARDS,
  SCOPE_BOUNDARY,
  SELLER_NORTH_STAR,
  SUCCESS_EXPECTATION,
} from "../lib/seller-knowledge.js";

export default defineTool({
  description: prompt`
    List the seller pain cards, success definition, and where Amazon sellers
    hang out. Use this before proposing campaigns so pitches stay user-first.
  `,
  effect: "read",
  inputSchema: z.object({
    persona: z
      .enum([
        "owner_run_brand",
        "manufacturer",
        "wholesaler",
        "high_drr_seller",
        "small_seller",
        "agency",
        "any",
      ])
      .default("any")
      .describe("Optional persona filter for pain cards."),
  }),
  async execute({ persona }) {
    const pains =
      persona === "any"
        ? PAIN_CARDS
        : PAIN_CARDS.filter((p) => p.bestPersonas.includes(persona));

    return {
      sellerNorthStar: SELLER_NORTH_STAR,
      successExpectation: SUCCESS_EXPECTATION,
      scopeBoundary: SCOPE_BOUNDARY,
      pains,
      channels: CHANNEL_WHERE_SELLERS_ARE,
    };
  },
});
