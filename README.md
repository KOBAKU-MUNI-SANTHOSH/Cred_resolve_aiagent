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
