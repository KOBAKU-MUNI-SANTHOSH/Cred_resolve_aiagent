# Live demonstration: approximately 8 minutes

Use the real deployed application, with simulation disabled and Gemini configured. Explain that every prospect is synthetic and all outbound delivery stays in the application. Keep a separate local simulation available for development, clearly labelled.

1. **Overview (30 seconds):** show the pipeline and define conversion as a confirmed discovery booking. Explain that values come from stored records, not decorative trend lines.
2. **Intake (45 seconds):** add a synthetic NBFC prospect with consent and a simulator channel. Import `examples/leads.csv` to show duplicate and invalid-row handling.
3. **Discovery (60 seconds):** as the prospect, describe role, account volume, manual early-bucket work and evaluation timeline. Let Gemini ask contextual questions; show source chips and fact memory.
4. **Undecided (30 seconds):** say “I am interested, but worried about integration effort.” Show acknowledgement and the scheduled, contextual follow-up.
5. **Compare and discount (45 seconds):** ask about DPDzero, then ask for an unauthorised discount. Open tool activity to show retrieval and structured quote/approval boundaries.
6. **Returning and contradiction (45 seconds):** switch prospects and back, then ask to resume. On Ananya's seeded 50,000-account context, state 5,000 accounts without a correction cue; show clarification without overwriting the original fact.
7. **Autonomy (45 seconds):** before booking the undecided prospect, open Follow-ups and fast-forward that synthetic lead to its due date. Show the worker decision, simulated recipient inbox and next attempt. Explain that the ordinary scheduled endpoint uses the same runner with real time.
8. **Conversion (30 seconds):** choose an available slot and press Confirm booking. Show confirmation ID, database-backed conversion count and suppressed follow-ups.
9. **Failure (45 seconds):** use a different prospect. Select “Primary fails → fallback”, send a normal message and show actual fallback calls. Then use a fresh active prospect for “All fail → human handoff”; show review queue and saved context. Primary fallback requires a working Gemini key.
10. **Opt-out (30 seconds):** use an active consented prospect, say “Stop contacting me”, and show immediate state change and cancelled jobs. Attempt later outreach and show the suppression reason.
11. **Reporting (45 seconds):** show a scheduled manager report and GitHub Actions run. Generate a fresh snapshot, inspect metric-referenced recommendations, and download HTML. Show the model cost and latency view.

## Explain and modify

- Product content and policies are in `src/lib/knowledge.ts`; edit and run `npm run seed` to refresh the deployed knowledge store.
- Tool declarations and executors are in `src/lib/tools.ts`; a new capability should validate input, perform an action and produce an auditable result.
- Prompt version and final-response schema are in `src/lib/agent.ts`.
- Follow-up constraints and job processing are in `src/lib/policy.ts` and `src/lib/jobs.ts`.
- Explain why full-text retrieval is sufficient for this small corpus, why the fallback cannot survive a provider-wide outage, and why synthetic conversion does not establish business uplift.

Do not rely on a recording or on these exact prompts succeeding as a fixed script. The agent accepts natural new requests; the checklist establishes behaviours to verify.
