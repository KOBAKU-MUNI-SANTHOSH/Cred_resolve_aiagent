# Estimated unit economics

All business baselines below are illustrative assumptions. Token usage is measured by the Gemini API when configured; the app does not invent usage for offline simulation.

## Model cost

Published standard paid rates checked on 14 December 2026:

| Candidate             | Input / million tokens | Output / million tokens |
| --------------------- | ---------------------: | ----------------------: |
| Gemini 3.6 Flash      |               USD 0.75 |                USD 3.75 |
| Gemini 3.5 Flash-Lite |               USD 0.30 |                USD 2.50 |

Source: [Gemini API pricing](https://aistudio.google.com/docs/pricing). The Flash rates have a published future change; recheck rates before using this model outside the submission period. Output estimates include reported thinking tokens. Unknown model IDs do not receive an invented price; the deployment must configure the rate if switching candidates.

The final 12-workflow live run used 44,751 reported tokens with Gemini 3.5 Flash-Lite and produced a USD 0.019258 paid-rate estimate. Gemini 3.1 Flash-Lite used 15,688 reported tokens; its paid rate was not verified, so no paid-rate estimate is claimed. The owner's configured API billing tier reported zero actual expenditure for these calls, subject to provider invoice verification.

`estimated_model_cost = (input_tokens × input_rate + output_tokens × output_rate) / 1,000,000`

Illustrative three-call conversation, each call using 1,500 input and 350 output tokens:

- Flash: `(4,500 × 0.75 + 1,050 × 3.75) / 1,000,000 = USD 0.0073125`.
- Flash-Lite: `(4,500 × 0.30 + 1,050 × 2.50) / 1,000,000 = USD 0.003975`.

These are estimates, not observed conversations. Actual totals include retries, tool rounds, reports and follow-up generation. Retrieval does not use embeddings, so embedding API cost is zero in this implementation. Inference on a configured free API tier can have zero billed token cost within quota; that is separate from the paid-rate estimate. The code cannot independently verify a provider invoice.

## Business assumptions and sensitivity

Assume 100 prospects per month, 12 minutes of discovery per prospect, human cost 300 INR/hour, and a baseline 10% demo booking rate. Human discovery cost is `100 × 12 / 60 × 300 = 6,000 INR`, or 600 INR per booked demo.

Illustrative AI scenario: 4 minutes of human review per prospect and 20% demo booking rate. Human review cost becomes 2,000 INR; model and infrastructure costs must be added. Neither the time reduction nor conversion improvement is observed in this assignment.

For lead count `L`, cost per prospect `C`, and demo booking probability `p`:

`cost_per_demo = C / p`

To match the assumed human baseline of 600 INR/demo:

`breakeven_AI_demo_rate = AI_cost_per_prospect_INR / 600`

For example, **assuming** total AI-assisted cost of 24 INR/prospect, breakeven is 4%. This is an assumption-based sensitivity example, not a currency conversion or verified operating cost. The dashboard retains provider estimates in USD and does not silently convert currencies.

Hosting expenditure is expected to be zero only while the personal demo stays within Vercel, Supabase and public GitHub Actions free-plan limits. API billing, labour, external channels and production compliance costs are not covered by that statement. Cost per conversion is undefined when no booking exists.
