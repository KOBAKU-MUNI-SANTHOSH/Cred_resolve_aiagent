# Architecture and engineering choices

```mermaid
flowchart TD
  UI[Next.js sales workspace] --> API[Authenticated route handlers]
  API --> Policy[Server consent and commercial policy]
  Policy --> Agent[Bounded Gemini conversation loop]
  Agent --> KB[Source-labelled retrieval]
  Agent --> Tools[Lead facts / slots / booking / follow-up / handoff]
  KB --> DB[(Supabase PostgreSQL + full-text index)]
  Tools --> DB
  Agent --> Logs[Model usage and audit events]
  Logs --> DB
  Actions[GitHub Actions: scheduled tick] -->|Separate bearer secret| Jobs[Due-job runner]
  Jobs --> Policy
  Jobs --> DB
  Jobs --> Inbox[Simulated prospect inbox]
  Jobs --> Reports[Daily report + validated recommendations]
  Reports --> Manager[In-app manager inbox + HTML archive]
```

## ADR 1: one application on free hosting

Next.js keeps the UI and server API in one TypeScript project on Vercel Hobby. Supabase supplies persistent PostgreSQL over HTTPS. These free plans suit a personal assignment demo within quotas. A separate FastAPI/React deployment would add services and configuration under today's deadline. Paid always-on hosting is the production alternative.

Vercel serverless functions do not run a permanent scheduler. GitHub Actions sends authenticated POST requests to `/api/jobs/tick` at minutes 7, 22, 37 and 52. Due work and idempotency live in the database, so invocations can retry and catch up after schedule delays. Each invocation handles a small batch to stay within the function time budget. Supabase inactivity pausing and GitHub schedule delays are documented limitations.

## ADR 2: Gemini with controlled tools

Primary: `gemini-3.5-flash-lite`. Fallback: `gemini-3.1-flash-lite`. The planned `gemini-3.6-flash` hit timeouts and a free-tier quota during live testing. Flash-Lite 3.5 completed the full 12-workflow benchmark; Flash-Lite 3.1 completed a real competitor workflow in 4.7 seconds. That 3.1 response omitted retrieval and invented product specifics, so a server source guard now replaces unsupported product claims with a conservative knowledge-base statement and citation. Commercial questions receive the server's quote-only terms even if the model misses the tool; direct memory questions use saved structured facts. Model IDs remain environment-configurable. The agent uses the official Google GenAI SDK and native function calling; it permits up to four tool rounds within a conversation time budget. Each model attempt is logged separately with tokens, duration, errors and cost estimate. A transient error receives one short-backoff retry, then fallback; quota errors skip the same-model retry. A common provider failure ends with saved context and a human queue entry.

Gemini is selected because the user has its API key. OpenAI and Anthropic were considered but would require different credentials and cost validation. The final primary follows the measured benchmark and observed account access, not an assumed quality ranking.

## ADR 3: source-labelled full-text retrieval

Ten curated documents cover six products, overview, competitor context, commercial policy and trust boundaries. PostgreSQL full-text search plus product/tag matches retrieves the top three documents. A local lexical equivalent supports credential-free development. Evaluate those retrieval implementations separately.

Embeddings and pgvector are deferred because this small, domain-specific corpus has explicit product names and terms. A larger, multilingual or paraphrase-heavy corpus would justify embedding evaluation. Retrieval returns sources, not commercial authority: structured commercial terms always state quote required and no agent discount authority.

## Data and transaction boundaries

The SQL migration defines leads, messages, bookings, followups, knowledge, events, llm_calls, reports and reviews. Leads hold structured facts, a rolling summary, consent and preferred channel. Knowledge has a generated full-text search vector. All tables have RLS enabled and no anonymous policies; the server uses a service-role credential. The browser receives neither that credential nor the Gemini key.

Booking uses a database transaction plus unique confirmed-slot and confirmed-lead indexes. Opt-out, closure and handoff cancel queued work. The final delivery transaction locks and rechecks the lead immediately before simulated delivery. Scheduled jobs are atomically claimed; follow-up attempt keys, message IDs and daily report dates prevent duplicates. Local development uses an atomic JSON file under `.data/`; that adapter is disabled on Vercel.

## Public application interfaces

| Interface                                            | Behaviour                                                        |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| `GET /api/health`                                    | Public liveness and configuration booleans; no secrets           |
| `GET /api/session`                                   | Session and integration mode                                     |
| `POST /api/auth`, `/api/logout`                      | Operator session with signed HttpOnly cookie                     |
| `GET /api/workspace`, `/api/leads/:id`, `/api/slots` | Authenticated dashboard, transcript and available slots          |
| `POST /api/leads`, `/api/leads/import`               | Validated synthetic form/CSV intake; preserve duplicate consent  |
| `POST /api/chat`                                     | Lead ID, message, UUID request ID and optional fault injection   |
| `POST /api/bookings`                                 | Explicit operator confirmation of an available slot              |
| `POST /api/followups/schedule`, `/api/followups/run` | Queue work, run real clock or isolated synthetic time simulation |
| `POST /api/jobs/tick`                                | Scheduler bearer token; real wall-clock work only                |
| `POST /api/reports`, `GET /api/reports/:id`          | On-demand manager report and escaped HTML export                 |
| `POST /api/reviews`                                  | Human correctness label and note                                 |

## Security and reliability boundaries

The demo has one operator role, a signed expiring session, same-origin write checks, validation and separate scheduler authentication. Public deployments require a long operator password and random session/scheduler secrets. API exceptions include request IDs. Structured logs avoid API keys; CSV rejects malformed rows independently. All channels terminate in in-app simulators and SQL restricts synthetic recipients. The lightweight process-local login throttle is not a distributed abuse-control system.

Prompt instructions, source attribution, schema validation and commercial checks reduce risk; they do not prove every free-text claim is grounded. Human review and adversarial evaluation remain necessary. This is not a production financial or compliance system.
