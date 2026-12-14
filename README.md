# CredResolve Sales Agent

A B2B AI sales workspace for synthetic bank, NBFC, fintech and ARC prospects. The conversion is a **confirmed demo booking**, not a sale or recovered debt.

**Live demo:** https://cred-resolve-aiagent.vercel.app/ · **Repository:** https://github.com/KOBAKU-MUNI-SANTHOSH/Cred_resolve_aiagent. An operator password is required; the project owner can retrieve it from their ignored `.env.local` file. This independent assignment uses only synthetic prospects and simulated outbound messages.

## Open and leave the live workspace

1. Open the live demo and enter the value of `DEMO_PASSWORD` from the project owner's local `.env.local` file. This value is also configured as a Vercel production environment variable. Do not put the password in GitHub or this README.
2. To **sign out**, look at the bottom of the left sidebar, beside **Demo operator**, and click the small exit icon (arrow leaving a box). The app clears the operator session and returns to the password screen. On a narrow screen, open the sidebar first.
3. If login says “Incorrect operator password or missing server configuration,” check that the entered value matches the deployed `DEMO_PASSWORD` exactly, including letter case. The owner can check or update the Vercel value under **Project → Settings → Environment Variables**, then redeploy if it changes.

For a short presentation, follow the [live demo checklist](docs/DEMO_SCRIPT.md): create a synthetic lead, show a cited Gemini conversation and stored context, book an available demo slot, inspect follow-up suppression, and open the daily report.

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

The production deployment was checked on **14 December 2026** at commit [`76339f8`](https://github.com/KOBAKU-MUNI-SANTHOSH/Cred_resolve_aiagent/commit/76339f8ee692cb2474f9ea04020fc2d5e6645c7f), tagged [`v1.0-submission`](https://github.com/KOBAKU-MUNI-SANTHOSH/Cred_resolve_aiagent/tree/v1.0-submission). Vercel showed the deployment ready and GitHub application checks passed. The live manager inbox showed a daily report from **7 synthetic leads and 1 confirmed discovery booking**. A booking confirmation, model fallback, human handoff, opt-out suppression, and persisted state were exercised in the live app. See the [production smoke record](docs/results/live-smoke.md) for the exact observations and limits.

```powershell
npm run typecheck
npm test
npm run build
npm run evaluate
npm run sample-report
```

Run `npm run evaluate:postgres` after configuring Supabase, and `npm run benchmark` with a real Gemini key. Live model results are never substituted with simulator results. The 28 regression tests, typecheck, and production build passed. Both local and live PostgreSQL retrieval scored 12/12 on the small labelled query set. The final two-model benchmark completed 12/12 workflows for each configured model, with 5/6 expected source checks each; these are short synthetic workflows with heuristic policy checks, not a business conversion study. Full transcripts, earlier failed runs, the production smoke record, and the generated synthetic sample report are in `docs/results/`.

## Submission documentation

- [Business problem, customer segments and KPIs](docs/BUSINESS.md)
- [Architecture, interfaces and technology decisions](docs/ARCHITECTURE.md)
- [Deployment and account setup](docs/DEPLOYMENT.md)
- [Evaluation method and observed improvement](docs/EVALUATION.md)
- [Estimated unit economics](docs/UNIT_ECONOMICS.md)
- [Live demonstration checklist](docs/DEMO_SCRIPT.md)
- [Known limitations and improvements](docs/LIMITATIONS.md)

## Secrets and cloud setup

The migration has been applied to the owner's Supabase project and six synthetic leads seeded; a seventh synthetic lead was added during live verification. The app runs on Vercel Hobby with `ALLOW_SIMULATION=false`, a server-side Gemini key, an operator password, and persistent PostgreSQL. GitHub Actions has `APP_URL` and protected `SCHEDULER_TOKEN` configured for autonomous jobs. The protected scheduler was successfully run by manual GitHub Actions dispatch, including the after-5-pm daily report. An automatic cron trigger had not been observed at submission time. The app refuses ephemeral local persistence on Vercel.

The live walkthrough confirmed a cited Gemini response, database-backed demo booking, and in-app management report. See the deployment guide and evaluation notes for reproduction and limitations. No real prospects are contacted, and no business revenue or recovered debt is claimed.
