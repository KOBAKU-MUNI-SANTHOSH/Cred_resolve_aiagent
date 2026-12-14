# Run and deploy

## Local development

1. Install Node.js 24 and run `npm ci`.
2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`.
3. With no Supabase credentials, the app stores synthetic data in `.data/workspace.json` across local restarts.
4. For deterministic offline demonstration, explicitly set `ALLOW_SIMULATION=true`. The UI and each simulated assistant message are labelled.
5. Run `npm run dev`, then visit http://localhost:3000.

Local development without `DEMO_PASSWORD` permits local operator access. A public deployment requires a password of at least 12 characters and a session secret of at least 32 characters. The development JSON adapter refuses to run on Vercel, preventing false claims of persistent cloud storage.

## Supabase Free

1. Create a Free organisation and a project named `credresolve-sales-demo`. The account owner must enter and retain the database password.
2. Keep the Data API enabled. Anonymous access is not needed.
3. Execute `supabase/migrations/001_initial.sql` in the SQL editor. It is safe to rerun the initial migration on this prototype schema.
4. Save the project URL and backend secret API key into `.env.local` as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The historical variable name also accepts the modern `sb_secret_` key. Use a server-side key only; never a `NEXT_PUBLIC_` variable.
5. Run `npm run seed`. Existing lead, message and follow-up IDs are preserved; the curated knowledge documents refresh.
6. Run `npm run evaluate:postgres` to validate the twelve production retrieval questions.

## Vercel Hobby

1. Install/connect Vercel's GitHub app for **only** `KOBAKU-MUNI-SANTHOSH/Cred_resolve_aiagent` if possible. This requires account-owner approval.
2. Import that existing repository, select the personal Hobby team, framework Next.js, project name `cred-resolve-aiagent`, and the default build command `npm run build`.
3. Set production environment variables from `.env.local`: `GEMINI_API_KEY`, both model IDs, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_PASSWORD`, `SESSION_SECRET`, `SCHEDULER_TOKEN`, `GEMINI_BILLING_TIER=free` only if the key actually uses the free API tier, and `ALLOW_SIMULATION=false`.
4. Generate independent random session and scheduler secrets; retain the operator password privately for the evaluator. Do not commit credentials.
5. Deploy, open https://cred-resolve-aiagent.vercel.app/, log in and verify `/api/health`, lead intake, a real Gemini response, sources and an actual booking record.
6. Verify persistence across a redeploy before claiming the deployment complete. GitHub pushes should trigger subsequent deployments; keep the previous working deployment available for rollback.

## Autonomous worker

In GitHub repository settings, set Actions **variable** `APP_URL` to the Vercel production URL and Actions **secret** `SCHEDULER_TOKEN` to the same value used on Vercel. Enable Actions and manually run the scheduler once to verify authentication. Observe the next scheduled run without pressing an application button. No Codex desktop automation is involved.

The worker checks stale, qualified/engaged prospects, due follow-ups, consent, stage, quiet hours and frequency caps. Jobs are delivered only to simulated inboxes. Daily reports are created after 5 pm IST and automatically archived in the manager inbox. GitHub can delay or drop schedule events; subsequent ticks catch up due work, and exact scheduling is not guaranteed.

## Verification commands

```powershell
npm run typecheck
npm test
npm run build
npm run evaluate
npm run evaluate:postgres
npm run benchmark
```

The first three checks require no external credentials. `evaluate` measures local retrieval; `evaluate:postgres` requires the seeded Supabase project; `benchmark` makes real Gemini calls using isolated synthetic stores. Inspect saved transcripts and quotas before reporting results.

## Known free-tier limits

- Vercel Hobby is for personal, non-commercial projects and has usage/function limits.
- Supabase Free includes 500 MB database capacity, no included automatic backup, and may pause low-activity projects after a week. Export important demo data.
- Gemini API quotas depend on the project and model. A Gemini app subscription does not establish the API billing tier.
- Standard GitHub-hosted Actions runners are free for public repositories; schedules may be delayed and public-repository schedules disable after prolonged inactivity.

Sources: [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Supabase pricing](https://supabase.com/pricing), [Gemini API pricing](https://aistudio.google.com/docs/pricing), [GitHub scheduling](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
