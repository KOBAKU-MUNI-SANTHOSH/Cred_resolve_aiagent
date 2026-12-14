# Production smoke test — 14 December 2026, IST

Public application: https://cred-resolve-aiagent.vercel.app/  
Repository: https://github.com/KOBAKU-MUNI-SANTHOSH/Cred_resolve_aiagent

The owner configured Vercel Hobby and a persistent Supabase Free project. The operator password and all API credentials are stored outside Git. Only synthetic prospects and simulated outbound channels were used.

| Check | Observed result |
| --- | --- |
| Database migration and seed | SQL editor reported success; six initial synthetic leads and ten knowledge documents appeared in the live dashboard. |
| Production retrieval | 12/12 labelled questions retrieved the expected document in the top three; see `retrieval-postgres.json`. |
| Real Gemini conversation | Ananya's 50,000-account NBFC concern was recalled, and the answer cited Aastra. The initial reply offered an unavailable 1 pm time; a server guard was added and regression-tested. |
| Confirmed conversion | Booking `CR-B8C16370` reserved 15 Dec, 10 am IST. The dashboard showed one confirmed demo and 16.67% synthetic lead-to-demo conversion at the time. |
| Persistence after redeploy | After Vercel redeployed the guard commit, a fresh page load still showed the booking and its conversation. |
| Primary model outage | Fault injection invoked the real `gemini-3.1-flash-lite` fallback. The response was grounded by the source guard and cited the DPDzero comparison. |
| Complete model outage | A separate synthetic lead's conversation was saved, stage changed to Escalated, and a human review item was queued. |
| Follow-up and opt-out | A consented synthetic lead received a pending contextual follow-up. “Stop contacting me” immediately changed the stage to Opted out and suppressed the queued job. The simulated inbox stayed empty. |
| Management report | The protected GitHub Actions job succeeded after 5 pm IST. Its response included `report_id: daily-2026-12-14`; the in-app manager inbox showed a daily report with seven synthetic leads and one confirmed booking. |

The GitHub Actions run above was manually dispatched to verify the protected worker after 5 pm. The cron schedule is configured for four checks per hour, but its timing is subject to GitHub delays. All conversion and cost figures here describe this assignment demo, not real CredResolve business outcomes.
