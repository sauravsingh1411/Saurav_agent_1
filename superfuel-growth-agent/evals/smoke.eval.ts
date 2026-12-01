import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Lists seller pains then proposes a grounded campaign.",
  async test(t) {
    await t.send(
      "Use tools. First list seller pains for owner_run_brand. Then propose one LinkedIn campaign using the 'too few launches become winners' pain, with CTA to see a 30-day plan.",
    );
    t.succeeded();
    t.calledTool("list_seller_pains");
    t.calledTool("propose_campaign");
  },
});
