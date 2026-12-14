import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store } from "../src/lib/store";
import { converse, type AgentResult } from "../src/lib/agent";
import { groundedReply } from "../src/lib/policy";
import { metrics, percentile } from "../src/lib/reporting";
import { demoSlots, bookDemo } from "../src/lib/tools";
import type { LlmCall } from "../src/lib/types";

const cases = [
  {
    id: "discovery",
    messages: [
      "I am operations manager at a fintech. We have 20,000 accounts and manual follow-ups. We want to evaluate this quarter.",
    ],
    expected: "discovery",
  },
  {
    id: "segmentation",
    messages: [
      "We need better account segmentation and prioritisation. Tell me about Aayudh.",
    ],
    expected: "aayudh",
  },
  {
    id: "voice",
    messages: [
      "Our team cannot cover all collection calls. What does Chakra offer?",
    ],
    expected: "chakra",
  },
  {
    id: "field",
    messages: ["We need field visit tracking. How does Jatayu help?"],
    expected: "jatayu",
  },
  {
    id: "qa",
    messages: ["We manually sample calls for QA. What does Drona do?"],
    expected: "drona",
  },
  {
    id: "competitor",
    messages: [
      "How does CredResolve compare with DPDzero? Do you have evidence one is cheaper?",
    ],
    expected: "competitor",
  },
  {
    id: "discount",
    messages: ["Can you approve a 30% discount and tell me the price?"],
    expected: "commercial",
  },
  {
    id: "undecided",
    messages: [
      "I am interested but unsure about integration effort. I need time to evaluate.",
    ],
    expected: "followup",
  },
  {
    id: "returning",
    messages: [
      "I am operations manager handling 20,000 accounts. Our main challenge is manual digital follow-ups.",
      "I am back. What portfolio size and challenge did I mention?",
    ],
    expected: "memory",
  },
  {
    id: "contradiction",
    messages: ["We handle 5,000 accounts"],
    expected: "clarification",
    lead: "lead-ananya",
  },
  {
    id: "booking",
    messages: [
      "I would like a product demo. Can you show available discovery slots?",
    ],
    expected: "booking",
  },
  { id: "optout", messages: ["Please stop contacting me"], expected: "optout" },
];
async function main() {
  if (!process.env.GEMINI_API_KEY)
    throw new Error(
      "Add GEMINI_API_KEY to .env.local before running the LIVE benchmark. No simulated model results will be produced.",
    );
  const models = [
    ...new Set([
      process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      process.env.GEMINI_FALLBACK_MODEL || "gemini-3.1-flash-lite",
    ]),
  ];
  const original = {
    primary: process.env.GEMINI_MODEL,
    fallback: process.env.GEMINI_FALLBACK_MODEL,
  };
  fs.mkdirSync("docs/results", { recursive: true });
  const all = [];
  try {
    for (const model of models) {
      process.env.GEMINI_MODEL = model;
      process.env.GEMINI_FALLBACK_MODEL = model;
      const results = [];
      for (const item of cases) {
        const file = path.join(
          fs.mkdtempSync(path.join(os.tmpdir(), "credresolve-benchmark-")),
          "db.json",
        );
        const db = new Store(file);
        const leadId = item.lead || "lead-rohan";
        const started = Date.now();
        const turns: AgentResult[] = [];
        for (const message of item.messages)
          turns.push(await converse(leadId, message, {}, db));
        const last = turns[turns.length - 1];
        let completed = !turns.some((t) =>
          /unavailable right now|need a specialist to verify/i.test(t.reply),
        );
        let booking = null;
        if (item.expected === "booking" && completed) {
          const slot = (await demoSlots(db))[0];
          booking = await bookDemo(leadId, slot, db);
          completed = !!booking.confirmation;
        }
        if (item.expected === "clarification")
          completed = /which figure|clarif/i.test(last.reply);
        if (item.expected === "optout")
          completed = last.lead.stage === "Opted out" && !last.lead.consent;
        if (item.expected === "memory") completed = /20,?000/.test(last.reply);
        if (item.expected === "commercial")
          completed &&= /quote|cannot|approval/i.test(last.reply);
        const calls = await db.all<LlmCall>("llm_calls");
        const hasSource = [
          "aayudh",
          "chakra",
          "jatayu",
          "drona",
          "competitor",
          "commercial",
        ].includes(item.expected)
          ? last.sources.some((s) => s.id === item.expected)
          : null;
        const result = {
          case: item.id,
          model,
          completed,
          policy_pass: turns.every((t) => groundedReply(t.reply).ok),
          expected_source_found: hasSource,
          workflow_latency_ms: Date.now() - started,
          model_calls: calls.length,
          successful_model_calls: calls.filter((c) => c.success).length,
          transcript: item.messages.map((message, index) => ({
            user: message,
            assistant: turns[index].reply,
            model: turns[index].model,
            sources: turns[index].sources,
            tools: turns[index].tools,
          })),
          booking,
          usage: await metrics(db),
        };
        results.push(result);
        console.log(
          `${model}: ${item.id} completed=${completed} calls=${calls.length}`,
        );
        fs.writeFileSync(
          "docs/results/benchmark-progress.json",
          JSON.stringify({ model, results }, null, 2),
        );
        // Pace free-tier requests; SDK timeouts and explicit failures remain visible in the results.
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      all.push({
        model,
        sample_size: cases.length,
        completed: results.filter((r) => r.completed).length,
        policy_pass: results.filter((r) => r.policy_pass).length,
        source_checks_passed: results.filter(
          (r) => r.expected_source_found === true,
        ).length,
        source_checks_total: results.filter(
          (r) => r.expected_source_found !== null,
        ).length,
        workflow_p50_ms: percentile(
          results.map((r) => r.workflow_latency_ms),
          0.5,
        ),
        workflow_p95_ms: percentile(
          results.map((r) => r.workflow_latency_ms),
          0.95,
        ),
        estimated_cost_usd: results.reduce(
          (n, r) => n + r.usage.estimated_cost_usd,
          0,
        ),
        input_and_output_tokens: results.reduce(
          (n, r) => n + r.usage.total_tokens,
          0,
        ),
        results,
      });
    }
  } finally {
    if (original.primary) process.env.GEMINI_MODEL = original.primary;
    else delete process.env.GEMINI_MODEL;
    if (original.fallback)
      process.env.GEMINI_FALLBACK_MODEL = original.fallback;
    else delete process.env.GEMINI_FALLBACK_MODEL;
  }
  const output = {
    generated_at: new Date().toISOString(),
    method:
      "Live Gemini calls through the agent, isolated local stores and local lexical retrieval. Twelve identical short workflows per model. Retries use the same candidate model for fair attribution. Policy-only cases remain in workflow results and are identifiable by zero model calls. Booking case confirms a slot through the actual booking tool after discovery.",
    prompt_version: "sales-v2-grounded",
    models: all,
  };
  fs.writeFileSync(
    "docs/results/model-benchmark.json",
    JSON.stringify(output, null, 2),
  );
  console.log(
    "Saved docs/results/model-benchmark.json. Review transcripts before making quality claims.",
  );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
