# CredResolve Sales Agent

A B2B AI sales workspace for synthetic bank, NBFC, fintech and ARC prospects. The conversion is a **confirmed demo booking**, not a sale or recovered debt.

## Development

Requires Node.js 22+ (Node 24 recommended).

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Enter secrets in `.env.local`, never in source code. Open http://localhost:3000. Without Supabase, development uses a local JSON store in `.data/`; deployment requires Supabase. Without Gemini, simulation must be explicitly enabled and is labelled throughout the interface.

## Business baseline

CredResolve publicly describes collections infrastructure for lenders: Aayudh (strategy), Aastra (playbooks), Chakra (voice), Jatayu (field), Vajra (legal), and Drona (call QA). This independent assignment prototype does not claim to implement those products or represent an official integration.

The agent qualifies operational needs, recommends relevant capabilities using cited public material, handles objections and books a discovery session. Pricing requires a custom quote; the agent has no authority to grant discounts.

Meaningful phases: foundation; lead-to-demo flow; follow-ups and reporting; evaluation and reliability; submission documentation.

## What works

- Source-labelled sales discovery with Gemini native tools; returning memory and contextual qualification.
- Form/CSV intake, deduplication, commercial policy, transactional demo bookings and specialist handoff.
- Consent-enforced follow-up queue, isolated time simulation, synthetic recipient inbox and decision audit.
- Daily management inbox, HTML reports, recorded model cost/latency and a human review queue.
- Six-screen responsive dashboard and operator/scheduler authentication.

## Verification and evidence

```powershell
npm run typecheck
npm test
npm run build
npm run evaluate
npm run sample-report
```

Run `npm run evaluate:postgres` after configuring Supabase, and `npm run benchmark` with a real Gemini key. Live model results are never substituted with simulator results. The local retrieval result and generated synthetic sample report are in `docs/results/`.

## Submission documentation

- [Business problem, customer segments and KPIs](docs/BUSINESS.md)
- [Architecture, interfaces and technology decisions](docs/ARCHITECTURE.md)
- [Deployment and account setup](docs/DEPLOYMENT.md)
- [Evaluation method and observed improvement](docs/EVALUATION.md)
- [Estimated unit economics](docs/UNIT_ECONOMICS.md)
- [Live demonstration checklist](docs/DEMO_SCRIPT.md)
- [Known limitations and improvements](docs/LIMITATIONS.md)

## Secrets and cloud setup

Execute `supabase/migrations/001_initial.sql`, set server-side Supabase variables, then run `npm run seed`. Deploy this repository to Vercel Hobby with the variables in `.env.example`; keep `ALLOW_SIMULATION=false` for the submission. Configure repository Actions variable `APP_URL` and secret `SCHEDULER_TOKEN` for autonomous work. The app refuses ephemeral local persistence on Vercel.

The cloud URL, live Gemini benchmark and production-database validation are pending until the account-owner setup and keys are complete. See the deployment guide for exact steps. No real prospects are contacted, and no business revenue or recovered debt is claimed.
