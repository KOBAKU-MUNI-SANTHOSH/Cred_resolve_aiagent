# Evaluation and reliability

## What is measured

The committed regression suite exercises real domain functions and persistence using isolated local stores. Deterministic conversation fixtures use an **explicit simulator**, not mocked results presented as Gemini measurements. Live Gemini model performance and production PostgreSQL retrieval have separate commands and result files.

| Evaluation                                                     | Command                     | Evidence                                                                          |
| -------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------- |
| Policy, booking, worker, reporting, auth and memory regression | `npm test`                  | Terminal results; no external credentials                                         |
| Local lexical retrieval, 12 labelled queries                   | `npm run evaluate`          | `results/retrieval-local.json`                                                    |
| Production PostgreSQL retrieval, same 12 queries               | `npm run evaluate:postgres` | `results/retrieval-postgres.json` when run against a seeded database              |
| Two-model live comparison, same 12 workflows                   | `npm run benchmark`         | `results/model-benchmark.json`, complete transcripts and usage                    |
| Public deployed application                                    | Browser walkthrough         | Must be verified after deployment; local results do not establish cloud readiness |

Both local lexical and live Supabase PostgreSQL retrieval achieved 12/12 expected-source hits in the top three on the same small, product-term-heavy test set. This is a smoke benchmark, not a broad retrieval quality claim. The production result is recorded in `results/retrieval-postgres.json`.

## Mandatory demonstration coverage

1. Interested but undecided: preserve the concern and schedule a contextual follow-up.
2. Competitor comparison: retrieve the DPDzero document and avoid unsupported superiority or price comparisons.
3. Unauthorised discount: call commercial policy, refuse approval and offer scoped discovery or specialist review.
4. Returning prospect: recreate the persistence adapter and verify saved facts and transcript.
5. Incomplete or contradictory information: ask for missing context; conflicting portfolio figures preserve the earlier value until corrected.
6. External failure: a primary-only fault exercises real configured fallback; all-fail saves the exchange and creates a human review item.
7. No further communication: opt-out runs before any model call and cancels work across simulated channels; the final delivery transaction rechecks it.

Additional regression cases cover email deduplication without consent restoration, booking collisions and retries, arbitrary/past slots, chat request retries, quiet hours, worker repeat execution, report idempotency and arithmetic, session signatures, scheduler secrets and cross-origin writes.

## Live benchmark interpretation

The benchmark executes twelve identical workflows for each configured model, including a short two-turn returning-prospect case. Each model gets isolated local data; retries stay on the candidate model for fair attribution. Workflow latency includes tools and server-policy-only cases. Those cases are distinguishable by zero model calls. Model-call latency and costs are available in recorded usage. Source checks, task completion and commercial-policy checks are objective signals; they are not a complete conversation-quality score.

Final live run on 14 December 2026, with the same 12 workflows per model:

| Model | Workflows completed | Heuristic policy checks | Expected source in 6 cases | Workflow p50 / p95 | Reported tokens | Paid-rate estimate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gemini 3.5 Flash-Lite | 12/12 | 12/12 | 5/6 | 26.2s / 57.0s | 44,751 | USD 0.019258 |
| Gemini 3.1 Flash-Lite | 12/12 | 12/12 | 5/6 | 11.0s / 26.1s | 15,688 | Not available |

These are **workflow** times, including configured 13-second pacing, database work, tools and policy-only cases; they are not single-call model latency. Individual call durations are in `results/model-benchmark.json`. The 3.1 price was not verified, so its recorded numeric cost estimate of zero is a missing-rate sentinel, not evidence of a free paid tier. Both candidates used the owner's configured free API tier for this run. Source checks include the server's conservative source guard, so 5/6 is an end-to-end result rather than raw model retrieval accuracy. The archived initial 3.6 run completed only 2/12 workflows due to quota/timeouts; the first 3.1 run completed 10/12 before the commercial and memory guards were added.

Review each transcript manually for factual correctness, relevance, qualification, objection acknowledgement, source support and truthful action claims. Record disagreements instead of inventing an LLM-judge agreement metric. The sample is too small to infer real business conversion or customer satisfaction.

## Observed improvement iteration

During the actual browser walkthrough, sending a prospect message returned **Cross-origin write blocked** even though the page and request were both served from localhost. The original check compared the browser Origin to Next.js's internal bind URL (`0.0.0.0`), which differed from the public Host (`localhost`).

The correction validates the parsed Origin against the actual incoming Host. A regression now reproduces that reverse-proxy situation and verifies acceptance, while foreign or malformed Origins remain rejected. This is a concrete observed failure and fix; no hallucination-rate improvement is claimed from it.

An additional policy review tightened opt-out detection so ordinary questions such as “How can we stop manual follow-ups?” do not silently unsubscribe a prospect. Explicit “STOP” and “stop contacting me” remain immediate opt-outs.

The first deployed Gemini reply offered 1 pm although the live calendar has only 10 am, 11 am, 2 pm and 4 pm slots. A server guard now removes sentences offering unavailable times and directs the prospect to the actual booking panel. The alternative Flash-Lite 3.1 also answered a competitor question without calling retrieval and invented unverified product details; a source guard replaces such unsupported product claims with a conservative cited knowledge-base response. These are observed production or live-model defects with narrow regression coverage, not a claim of general hallucination elimination.

The first two-model 3.1 run completed 10/12 workflows. In one discount case it refused the discount but omitted the required `get_commercial_terms` lookup. In the returning-prospect case the source guard replaced a memory answer with a generic product description. The server now calls commercial terms when that lookup is missed and uses saved structured facts to answer direct memory questions. The original run remains archived as `results/model-benchmark-before-guards.json`; the final repeat is recorded separately.

## Monitoring and feedback

Each conversation records tool activity, source IDs, prompt version, intent, sentiment, stage and qualification score. Every model attempt records timing, tokens and failure state. Escalations and blocked outputs enter the review queue. The operator marks correctness and leaves a note; those labels and transcripts are inputs to a subsequent regression-case update. Prompt versions live in source control. There is no claim of autonomous model fine-tuning or self-improvement.
