import type { Lead, Message, Followup } from "./types";
export function seedData(now = new Date()) {
  const ago = (hours: number) =>
    new Date(now.getTime() - hours * 3600000).toISOString();
  const base = {
    consent: true,
    preferred_channel: "email_simulator" as const,
    timezone: "Asia/Kolkata",
    facts: {},
    summary: "",
    objections: [],
    recommended_product: "",
    next_step: "Start discovery",
    lost_reason: "",
    synthetic: true,
    created_at: ago(48),
    updated_at: ago(3),
  };
  const leads: Lead[] = [
    {
      ...base,
      id: "lead-ananya",
      name: "Ananya Rao",
      email: "ananya@northstar.example",
      company: "Northstar Finance",
      segment: "NBFC",
      stage: "Qualified",
      score: 78,
      facts: {
        role: "Head of Collections",
        portfolio: "50,000 accounts",
        challenge: "Manual early-bucket follow-ups",
        timeline: "This quarter",
        decision_maker: "Collections director",
      },
      summary:
        "Ananya leads collections at a synthetic NBFC with 50,000 accounts. Interested in automated early-bucket follow-ups. Concern: integration effort. Ask about a scoped discovery session.",
      objections: ["Integration effort"],
      recommended_product: "Aastra",
      next_step: "Offer a scoped demo",
    },
    {
      ...base,
      id: "lead-rohan",
      name: "Rohan Mehta",
      email: "rohan@orbit.example",
      company: "Orbit Lending",
      segment: "Fintech",
      stage: "Engaged",
      score: 52,
      facts: {
        role: "Operations manager",
        challenge: "Improve calling coverage",
      },
      summary:
        "Rohan is comparing voice collection vendors including DPDzero. Wants evidence of product fit before scheduling.",
      objections: ["Competitor comparison"],
      recommended_product: "Chakra",
      next_step: "Compare pilot criteria",
    },
    {
      ...base,
      id: "lead-meera",
      name: "Meera Iyer",
      email: "meera@harbor.example",
      company: "Harbor Bank",
      segment: "Bank",
      stage: "New",
      score: 15,
    },
    {
      ...base,
      id: "lead-kabir",
      name: "Kabir Shah",
      email: "kabir@meridian.example",
      company: "Meridian Credit",
      segment: "NBFC",
      stage: "Qualified",
      score: 84,
      facts: {
        role: "VP Risk",
        portfolio: "100,000 accounts",
        challenge: "Inconsistent segmentation",
        timeline: "Within 60 days",
      },
      summary:
        "Kabir is evaluating portfolio segmentation and account prioritisation. Needs strategy engine discovery with a product specialist.",
      recommended_product: "Aayudh",
      next_step: "Schedule strategy walkthrough",
    },
    {
      ...base,
      id: "lead-sana",
      name: "Sana Khan",
      email: "sana@crest.example",
      company: "Crest ARC",
      segment: "ARC",
      stage: "Lost",
      score: 26,
      objections: ["Timing"],
      lost_reason: "Procurement deferred",
      next_step: "No further outreach",
    },
    {
      ...base,
      id: "lead-arjun",
      name: "Arjun Nair",
      email: "arjun@pine.example",
      company: "Pine Capital",
      segment: "Fintech",
      stage: "Opted out",
      score: 0,
      consent: false,
      next_step: "Communication blocked",
    },
  ];
  const messages: Message[] = [
    {
      id: "seed-message-1",
      lead_id: "lead-ananya",
      role: "user",
      content:
        "We handle about 50,000 accounts. Early-bucket follow-ups are manual, but I am worried about integration effort.",
      channel: "web",
      sources: [],
      model: "seed",
      created_at: ago(4),
    },
    {
      id: "seed-message-2",
      lead_id: "lead-ananya",
      role: "assistant",
      content:
        "Aastra's collection playbooks may fit that workflow. We should validate integration scope with your team rather than assume a timeline. Would a focused discovery session help?",
      channel: "web",
      sources: [
        {
          id: "aastra",
          title: "Aastra: autonomous collection playbooks",
          url: "https://credresolve.com/",
        },
      ],
      model: "seed",
      created_at: ago(4),
    },
  ];
  const followups: Followup[] = [
    {
      id: "seed-followup-1",
      lead_id: "lead-ananya",
      due_at: new Date(now.getTime() + 86400000).toISOString(),
      attempt: 1,
      status: "pending",
      channel: "email_simulator",
      reason:
        "Qualified prospect has an unresolved integration concern and no confirmed booking.",
      content: "",
      idempotency_key: "lead-ananya:1",
      claimed_at: null,
      delivered_at: null,
      created_at: ago(3),
    },
  ];
  return { leads, messages, followups };
}
