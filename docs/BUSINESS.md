# Business understanding and solution

## Business and audience

CredResolve describes AI-powered collections infrastructure for banks, NBFCs, fintech lenders and asset reconstruction companies. Its public product ecosystem covers strategy, automated playbooks, voice engagement, field operations, legal intelligence and call QA. This is an independent assignment prototype for **selling discovery of those capabilities**, not a borrower-facing collection system.

Public sources, reviewed 14 December 2026:

- [CredResolve products](https://credresolve.com/)
- [Company overview](https://credresolve.com/about)
- [DPDzero comparison source](https://www.dpdzero.com/)

The product descriptions are vendor statements. The prototype does not independently verify performance, certifications, compliance or customer outcomes.

## Product catalogue

| Product | Published capability                            | Relevant discovery question                                      |
| ------- | ----------------------------------------------- | ---------------------------------------------------------------- |
| Aayudh  | Segmentation and collection strategy            | Which accounts and delinquency buckets need different treatment? |
| Aastra  | Autonomous playbooks and channel switching      | Where do manual workflows or fragmented vendors slow follow-up?  |
| Chakra  | Context-aware voice AI                          | What call coverage and language needs should a pilot validate?   |
| Jatayu  | Field visit tracking and operational visibility | How are field visits and recovery records currently audited?     |
| Vajra   | Legal intelligence and decision support         | What legal workflow needs specialist discovery?                  |
| Drona   | Call quality auditing and training insights     | How much call QA is sampled manually today?                      |

The curated public corpus contains no verified official price list, contract duration or minimum commitment. These are **custom quote required**. Eligibility is discovery fit for a lender or authorised organisational buyer, not a credit or legal eligibility assessment. The agent cannot approve discounts, promise a free pilot or quote implementation time.

## Customer segments

1. **NBFC collections head:** high account volume, inconsistent early-bucket outreach, integration concerns.
2. **Bank operations or risk leader:** fragmented vendors, audit visibility, security and procurement requirements.
3. **Fintech operations manager:** growth outpacing calling capacity, automation and channel coverage.
4. **ARC or recovery operations leader:** field visibility, legal workflow discovery and specialist involvement.

## Sales journey and pain points

The following journey is an assignment hypothesis, not a claim about CredResolve's internal sales process:

```mermaid
flowchart LR
  A[Lead intake and channel consent] --> B[Contextual discovery]
  B --> C[Qualified need and decision context]
  C --> D[Source-grounded product discussion]
  D --> E[Objection resolution]
  E --> F[Confirmed discovery booking]
  E --> G[Consented contextual follow-up]
  G --> D
  E --> H[Specialist handoff]
  B --> I[Lost or opted out: stop outreach]
```

Common objections are price, integration effort, procurement timing, existing vendors, competitor comparison, security assurance, performance evidence, decision-maker availability, trust, and uncertainty about the next step. Responses acknowledge the concern, retrieve available evidence and ask a relevant next question. Unknown contractual, security and legal details route to a specialist.

## Conversion and KPIs

**Primary conversion:** an actual confirmed discovery booking with an ID and reserved slot. It is not sales revenue, pilot acceptance, recovery performance or a payment.

| Metric                       | Definition                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| Engaged                      | Prospect has entered sales discussion; current-stage counts are shown separately                  |
| Qualified                    | Evidence-based slot score at least 55; booked demos also count in the cumulative qualified metric |
| Qualification score          | Role 15, portfolio 20, challenge 25, timeline 15, decision-maker 15, current channels 10          |
| Demo conversion              | Distinct confirmed bookings / all synthetic leads                                                 |
| Follow-up conversion         | Bookings after a simulated delivery / distinct leads receiving simulated deliveries               |
| Model failure rate           | Failed model attempts / all recorded attempts, including injected failures                        |
| Latency p50/p95              | Nearest-rank percentiles over successful model-call durations                                     |
| Cost per qualified lead/demo | Estimated model spend / corresponding observed count; undefined when denominator is zero          |

Current-stage views and cumulative milestones should not be interpreted as a measured historical cohort funnel. Follow-up attribution is temporal association, not a causal lift measurement. Imported, seeded and time-simulated data are all synthetic.

## Value hypothesis and baseline assumptions

The agent aims to reduce time to first useful response, preserve context across sessions, make follow-up consistent, and save repetitive discovery work. These are hypotheses until tested against authorised operational data.

Illustrative baseline assumptions for unit economics: 100 inbound prospects per month; 10% lead-to-demo conversion; 12 minutes of human discovery work per prospect; 300 INR per human hour; 20% demo conversion in a future AI-assisted scenario. None are observed CredResolve business metrics. See UNIT_ECONOMICS.md for the sensitivity formula and measured model-cost inputs.
