# Known limitations and next improvements

- Synthetic organisation-level data does not establish real lead conversion, recovery uplift or customer satisfaction.
- The conversion is discovery booking in an application calendar. There is no Google/Outlook integration, payment processing, real email, WhatsApp, SMS or voice integration.
- Quote-based pricing and zero discount authority are assignment policies. The app does not invent official CredResolve commercial terms.
- Local simulation is deterministic and explicitly labelled. It is not evidence of a functioning LLM integration; the submitted deployment must use a real Gemini key.
- Local lexical retrieval and PostgreSQL full-text retrieval are different implementations and require separate measurements. Product-keyword-heavy questions are a limited evaluation set.
- The commercial output validator is heuristic. It reduces obvious unsupported quotes and guarantees but does not prove factual groundedness for every sentence. More adversarial testing, claim-level evidence checks and calibrated human evaluation are needed.
- Both model candidates use one provider. A provider-wide outage, missing key or exhausted quota can require human handoff rather than a successful AI reply.
- One operator role, process-local login throttling and a small synthetic dataset are appropriate for the assignment. Production needs distributed rate limiting, role-based access, tenant isolation, data retention, backups and stronger audit guarantees.
- Local JSON persistence is for development only. Cloud operation requires the SQL migration and real Supabase credentials. Free hosting/database/scheduler quotas and inactive-project pausing apply.
- Follow-up preferences support the application's IST demonstration. Full international preference parsing, holidays and robust cross-timezone scheduling require extension.
- Daily report delivery is the in-app manager inbox. External delivery requires an authorised provider integration; no messages are sent to other people by this project.
- Reports use cumulative snapshots. They do not represent controlled cohorts or causal follow-up attribution. Numerical claim validation is intentionally conservative.
- Stored review labels do not automatically retrain the model. The improvement loop requires selecting cases, changing prompts/knowledge and rerunning evaluation.
- Tool-round budgets, model timeouts and small job batches bound serverless execution, but exact availability or delivery times are not guaranteed.
