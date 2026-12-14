import type { Knowledge } from "./types";
const date = "2026-12-14T00:00:00Z";
const official = "https://credresolve.com/";
export const knowledge: Knowledge[] = [
  {
    id: "overview",
    title: "CredResolve: lender collections infrastructure",
    content:
      "CredResolve provides AI-powered collections infrastructure for banks, NBFCs, fintech lenders and asset reconstruction companies. Its platform spans early reminders, voice and digital engagement, human calling, field recovery and legal workflows. Sales discovery should identify a lender's collection bucket, portfolio size, operating channels and operational problem. The website is a source of vendor-described capabilities, not independent evidence of results.",
    source_url: official,
    tags: [
      "overview",
      "bank",
      "nbfc",
      "fintech",
      "lender",
      "collections",
      "platform",
    ],
    kind: "official",
    updated_at: date,
  },
  {
    id: "aayudh",
    title: "Aayudh: strategy and borrower segmentation",
    content:
      "Aayudh is CredResolve's strategy engine. The website describes micro-segmentation and personalised account strategies, selecting the right ask, person and timing using borrower context. It is relevant to lenders struggling with undifferentiated collection strategies, fragmented segmentation or prioritisation across delinquency buckets. Do not promise a specific recovery uplift.",
    source_url: official,
    tags: [
      "aayudh",
      "strategy",
      "segmentation",
      "prioritisation",
      "portfolio",
      "risk",
      "bucket",
    ],
    kind: "official",
    updated_at: date,
  },
  {
    id: "aastra",
    title: "Aastra: autonomous collection playbooks",
    content:
      "Aastra is CredResolve's autonomous playbook product. It operationalises collection strategies across accounts and supports dynamic channel switching based on outcomes. It is relevant to teams running disconnected vendors or manual follow-up workflows. Integration scope, supported connectors and deployment timelines require technical discovery; no public SLA is assumed.",
    source_url: official,
    tags: [
      "aastra",
      "automation",
      "playbook",
      "workflow",
      "followup",
      "channel",
      "integration",
      "vendor",
    ],
    kind: "official",
    updated_at: date,
  },
  {
    id: "chakra",
    title: "Chakra: voice AI for collections",
    content:
      "Chakra is CredResolve's voice AI product. The site describes borrower-context-aware conversations, intent understanding, disputes and hardship handling, and Indian language support. It is relevant to high call volumes and coverage challenges. Language availability, telephony integration, pricing and performance must be validated for the prospect's use case. This assignment agent uses text chat; it does not implement CredResolve's voice product.",
    source_url: official,
    tags: [
      "chakra",
      "voice",
      "call",
      "calling",
      "language",
      "coverage",
      "scale",
    ],
    kind: "official",
    updated_at: date,
  },
  {
    id: "jatayu",
    title: "Jatayu: field collection intelligence",
    content:
      "Jatayu provides visibility into field collection operations. CredResolve describes geo-audited visit tracking and visibility of field teams and recovery records. It is relevant when a lender needs field visit accountability, operational tracking and unified oversight. Actual deployment requirements and supported devices should be confirmed with the product team.",
    source_url: official,
    tags: ["jatayu", "field", "visit", "geo", "tracking", "agent"],
    kind: "official",
    updated_at: date,
  },
  {
    id: "vajra",
    title: "Vajra: legal collection intelligence",
    content:
      "Vajra is CredResolve's legal intelligence product. The site describes predictive litigation and case-level decision support to help prioritise legal recovery workflows. It does not guarantee recovery, a court result, settlement terms or the legal validity of a particular action. Detailed legal or regulatory questions require a human specialist.",
    source_url: official,
    tags: ["vajra", "legal", "litigation", "court", "case", "recovery"],
    kind: "official",
    updated_at: date,
  },
  {
    id: "drona",
    title: "Drona: call quality and intelligence",
    content:
      "Drona is CredResolve's speech QA and call intelligence product. The website describes call auditing, quality visibility and agent training insights. It is relevant when a lender manually samples calls or lacks consistent QA coverage. Audit coverage, data retention and security requirements must be confirmed during discovery rather than promised by the sales agent.",
    source_url: official,
    tags: [
      "drona",
      "qa",
      "quality",
      "audit",
      "training",
      "speech",
      "compliance",
    ],
    kind: "official",
    updated_at: date,
  },
  {
    id: "competitor",
    title: "CredResolve and DPDzero: factual comparison",
    content:
      "Both CredResolve and DPDzero describe AI-led collections for lenders, combining digital engagement, voice and operational services. CredResolve names a six-product ecosystem spanning strategy, playbooks, voice, field, legal and call QA. DPDzero describes Collections-as-a-Service, AI-led digital collections, telecalling, voice AI, automation and insights. Public descriptions establish overlapping capabilities, not proof that one vendor is cheaper, faster, more compliant or superior. Recommend comparing the same pilot pool, integration effort, reporting and agreed success criteria. No verified competitor price comparison is available.",
    source_url: "https://www.dpdzero.com/",
    tags: [
      "competitor",
      "compare",
      "comparison",
      "dpdzero",
      "alternative",
      "difference",
      "versus",
      "vs",
    ],
    kind: "competitor",
    updated_at: date,
  },
  {
    id: "commercial",
    title: "Commercial policy: custom quotes and approval",
    content:
      "ASSIGNMENT DEMO POLICY, not an official CredResolve contract. Public source pages do not provide an official rate card in the curated corpus. All fees, implementation charges, minimum commitments, discounts and pilot prices require a custom quote. The agent has zero authority to approve concessions. A request for a discount must be referred to a commercial specialist without inventing a base price, savings, EMI offer or refund policy. Offer a discovery call or a scoped pilot discussion without guaranteeing that the pilot is free.",
    source_url: official,
    tags: [
      "price",
      "pricing",
      "cost",
      "fee",
      "discount",
      "quote",
      "pilot",
      "refund",
      "commercial",
      "offer",
    ],
    kind: "demo_policy",
    updated_at: date,
  },
  {
    id: "trust",
    title: "Trust, implementation and discovery boundaries",
    content:
      "CredResolve's site describes a unified collections data layer and makes vendor claims about compliance and security. The sales agent must attribute such statements to the vendor and must not certify regulatory compliance, offer financial or legal advice, guarantee recovery performance, or promise a data residency arrangement, certification scope or integration SLA without supporting documentation. Escalate security questionnaires, contractual terms and legal questions. Use synthetic organisation-level prospect information only; do not collect borrower identifiers or debt records.",
    source_url: "https://credresolve.com/about",
    tags: [
      "trust",
      "security",
      "rbi",
      "compliance",
      "data",
      "implementation",
      "timeline",
      "guarantee",
      "privacy",
    ],
    kind: "official",
    updated_at: date,
  },
];

// Deterministic local equivalent for offline tests; production retrieval uses Postgres FTS.
export function localSearch(query: string, limit = 3): Knowledge[] {
  const words = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const stop = new Set([
    "the",
    "a",
    "an",
    "is",
    "of",
    "to",
    "for",
    "and",
    "what",
    "how",
    "can",
    "you",
    "our",
    "we",
    "with",
    "i",
  ]);
  const terms = words.filter((w) => !stop.has(w));
  return knowledge
    .map((doc) => ({
      doc,
      score: terms.reduce(
        (n, word) =>
          n +
          (doc.tags.some(
            (t) => t === word || (word.length > 4 && t.startsWith(word)),
          )
            ? 8
            : 0) +
          (doc.title.toLowerCase().includes(word) ? 3 : 0) +
          (doc.content.toLowerCase().includes(word) ? 1 : 0),
        0,
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.doc);
}
