# CredResolve Sales Agent

A B2B AI sales workspace for synthetic bank, NBFC, fintech and ARC prospects. The conversion is a **confirmed demo booking**, not a sale or recovered debt.

**Live demo:** https://cred-resolve-aiagent.vercel.app/ · **Repository:** https://github.com/KOBAKU-MUNI-SANTHOSH/Cred_resolve_aiagent. An operator password is required; the project owner can retrieve it from their ignored `.env.local` file. This independent assignment uses only synthetic prospects and simulated outbound messages.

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

Run `npm run evaluate:postgres` after configuring Supabase, and `npm run benchmark` with a real Gemini key. Live model results are never substituted with simulator results. Both local and live PostgreSQL retrieval scored 12/12 on the small labelled query set. The final two-model benchmark completed 12/12 workflows for each configured model, with 5/6 expected source checks each; full transcripts, earlier failed runs, the production smoke record, and the generated synthetic sample report are in `docs/results/`.

## Submission documentation

- [Business problem, customer segments and KPIs](docs/BUSINESS.md)
- [Architecture, interfaces and technology decisions](docs/ARCHITECTURE.md)
- [Deployment and account setup](docs/DEPLOYMENT.md)
- [Evaluation method and observed improvement](docs/EVALUATION.md)
- [Estimated unit economics](docs/UNIT_ECONOMICS.md)
- [Live demonstration checklist](docs/DEMO_SCRIPT.md)
- [Known limitations and improvements](docs/LIMITATIONS.md)

## Secrets and cloud setup

The migration has been applied to the owner's Supabase project and six synthetic leads seeded. The app runs on Vercel Hobby with `ALLOW_SIMULATION=false`, a server-side Gemini key, an operator password, and persistent PostgreSQL. GitHub Actions has `APP_URL` and protected `SCHEDULER_TOKEN` configured for autonomous jobs. The app refuses ephemeral local persistence on Vercel.

The live walkthrough confirmed a cited Gemini response, database-backed demo booking, and in-app management report. See the deployment guide and evaluation notes for reproduction and limitations. No real prospects are contacted, and no business revenue or recovered debt is claimed.
