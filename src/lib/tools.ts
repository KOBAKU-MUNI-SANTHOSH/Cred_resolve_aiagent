import { z } from "zod";
import { db, audit, Store, uid, timestamp } from "./store";
import { followupEligibility, nextBusinessTime } from "./policy";
import type { Booking, Lead, Followup, Knowledge, Review } from "./types";

export const factsSchema = z
  .object({
    role: z.string().max(200).optional(),
    portfolio: z.string().max(200).optional(),
    challenge: z.string().max(500).optional(),
    current_channels: z.string().max(200).optional(),
    timeline: z.string().max(200).optional(),
    decision_maker: z.string().max(200).optional(),
    budget: z.string().max(200).optional(),
    preferred_time: z.string().max(200).optional(),
  })
  .strict();

export async function demoSlots(store = db, now = new Date()) {
  const occupied = (
    await store.all<Booking>("bookings", { status: "confirmed" })
  ).map((b) => new Date(b.slot).toISOString());
  const slots: string[] = [];
  // IST slots at 10:00, 11:00, 14:00 and 16:00 for the next four business days.
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  for (let offset = 0; offset < 7 && slots.length < 12; offset++) {
    const date = new Date(`${day}T00:00:00+05:30`);
    date.setUTCDate(date.getUTCDate() + offset);
    if ([0, 6].includes(new Date(date.getTime() + 19800000).getUTCDay()))
      continue;
    for (const hour of [10, 11, 14, 16]) {
      const slot = new Date(date.getTime() + hour * 3600000).toISOString();
      if (new Date(slot) > now && !occupied.includes(slot)) slots.push(slot);
    }
  }
  return slots.slice(0, 12);
}
export async function bookDemo(leadId: string, slot: string, store = db) {
  const existing = (
    await store.all<Booking>("bookings", {
      lead_id: leadId,
      status: "confirmed",
    })
  )[0];
  if (existing) return existing;
  const parsed = new Date(slot);
  if (
    Number.isNaN(parsed.getTime()) ||
    !(await demoSlots(store)).includes(parsed.toISOString())
  )
    throw new Error("Choose one of the available future demo slots");
  const booking = await store.rpc<Booking>("book_demo", {
    p_lead_id: leadId,
    p_slot: parsed.toISOString(),
  });
  await audit(
    "booking_confirmed",
    `Discovery session confirmed: ${booking.confirmation}`,
    leadId,
    { slot: booking.slot, confirmation: booking.confirmation },
    store,
  );
  return booking;
}
export async function stopLead(
  leadId: string,
  stage: "Opted out" | "Lost" | "Escalated",
  reason: string,
  store = db,
) {
  const lead = await store.rpc<Lead>("stop_lead", {
    p_lead_id: leadId,
    p_stage: stage,
    p_reason: reason,
  });
  await audit(
    stage === "Opted out"
      ? "opt_out"
      : stage === "Lost"
        ? "lead_lost"
        : "human_handoff",
    reason,
    leadId,
    { summary: lead.summary },
    store,
  );
  if (stage === "Escalated") {
    const existing = await store.all<Review>("reviews", {
      lead_id: leadId,
      status: "open",
    });
    if (!existing.length)
      await store.insert<Review>("reviews", {
        id: uid(),
        lead_id: leadId,
        reason,
        status: "open",
        note: "",
        created_at: timestamp(),
      });
  }
  return lead;
}
export async function scheduleFollowup(
  leadId: string,
  reason: string,
  store = db,
  now = new Date(),
) {
  const lead = await store.get<Lead>("leads", leadId);
  if (!lead) throw new Error("Lead not found");
  const jobs = await store.all<Followup>("followups", { lead_id: leadId });
  const active = jobs.find((f) => ["pending", "processing"].includes(f.status));
  if (active) return active;
  const delivered = jobs.filter((f) => f.status === "delivered");
  const attempts = delivered.length
    ? Math.max(...delivered.map((f) => f.attempt))
    : 0;
  const blocked = followupEligibility(lead, attempts);
  if (blocked) return { scheduled: false, reason: blocked };
  const attempt = attempts + 1;
  const due = nextBusinessTime(
    new Date(now.getTime() + [1, 3, 7][attempt - 1] * 86400000),
    lead.timezone,
  );
  const preferred = lead.facts.preferred_time?.match(
    /\b([01]?\d|2[0-3]):([0-5]\d)\b/,
  );
  if (preferred && Number(preferred[1]) >= 9 && Number(preferred[1]) < 18) {
    const localDay = new Intl.DateTimeFormat("en-CA", {
      timeZone: lead.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(due);
    due.setTime(
      new Date(
        `${localDay}T${preferred[1].padStart(2, "0")}:${preferred[2]}:00+05:30`,
      ).getTime(),
    );
  }
  const job: Followup = {
    id: uid(),
    lead_id: leadId,
    due_at: due.toISOString(),
    attempt,
    status: "pending",
    channel:
      lead.preferred_channel === "whatsapp_simulator"
        ? "whatsapp_simulator"
        : "email_simulator",
    reason,
    content: "",
    idempotency_key: `${leadId}:${attempt}`,
    claimed_at: null,
    delivered_at: null,
    created_at: timestamp(),
  };
  try {
    await store.insert("followups", job);
  } catch (error) {
    const duplicate = (
      await store.all<Followup>("followups", {
        idempotency_key: job.idempotency_key,
      })
    )[0];
    if (duplicate) return duplicate;
    throw error;
  }
  await audit(
    "followup_scheduled",
    reason,
    leadId,
    { due_at: job.due_at, attempt, channel: job.channel },
    store,
  );
  return job;
}
export const toolDeclarations = [
  {
    name: "search_kb",
    description:
      "Retrieve source-labelled product, competitor and policy information. Use before making factual product claims.",
    parameters: {
      type: "OBJECT",
      properties: { query: { type: "STRING" } },
      required: ["query"],
    },
  },
  {
    name: "get_commercial_terms",
    description:
      "Get authoritative pricing and discount authority. Required before discussing prices or concessions.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "update_lead",
    description:
      "Record facts explicitly stated by this prospect. Never infer unsupported facts or overwrite a conflict without clarification.",
    parameters: {
      type: "OBJECT",
      properties: {
        facts: {
          type: "OBJECT",
          properties: Object.fromEntries(
            [
              "role",
              "portfolio",
              "challenge",
              "current_channels",
              "timeline",
              "decision_maker",
              "budget",
              "preferred_time",
            ].map((key) => [key, { type: "STRING" }]),
          ),
        },
      },
      required: ["facts"],
    },
  },
  {
    name: "get_demo_slots",
    description:
      "List actual available discovery slots. Dates are ISO UTC; display in IST.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "book_demo",
    description:
      "Reserve an available slot ONLY after the prospect explicitly confirms that exact slot in the conversation.",
    parameters: {
      type: "OBJECT",
      properties: { slot: { type: "STRING" } },
      required: ["slot"],
    },
  },
  {
    name: "schedule_followup",
    description:
      "Schedule a consented follow-up for an interested, undecided prospect without a booking.",
    parameters: {
      type: "OBJECT",
      properties: { reason: { type: "STRING" } },
      required: ["reason"],
    },
  },
  {
    name: "escalate_to_human",
    description:
      "Queue a specialist handoff for requested human help, contractual approval, legal questions or unresolved failure.",
    parameters: {
      type: "OBJECT",
      properties: { reason: { type: "STRING" } },
      required: ["reason"],
    },
  },
  {
    name: "mark_opt_out",
    description:
      "Immediately stop all outbound communication and cancel pending follow-ups.",
    parameters: { type: "OBJECT", properties: {} },
  },
];
export async function executeTool(
  name: string,
  input: Record<string, unknown>,
  leadId: string,
  store = db,
  bookingConsent = false,
) {
  switch (name) {
    case "search_kb":
      return (await store.search(
        z.string().min(1).max(1000).parse(input.query),
      )) as Knowledge[];
    case "get_commercial_terms":
      return {
        price: null,
        currency: "INR",
        pricing_status: "custom_quote_required",
        discount_authority: "none",
        approval_required: true,
        policy_label:
          "Assignment sales policy; not an official CredResolve offer",
        alternative:
          "Book discovery to scope a pilot and request an approved commercial proposal",
      };
    case "get_demo_slots":
      return { timezone: "Asia/Kolkata", slots: await demoSlots(store) };
    case "book_demo": {
      if (!bookingConsent)
        return {
          error:
            "Explicit confirmation of a listed slot is required. Ask the prospect to confirm or use the booking panel.",
        };
      return bookDemo(leadId, z.string().parse(input.slot), store);
    }
    case "update_lead": {
      const facts = factsSchema.parse(input.facts);
      const lead = await store.get<Lead>("leads", leadId);
      if (!lead) throw new Error("Lead not found");
      return store.patch<Lead>("leads", leadId, {
        facts: { ...lead.facts, ...facts },
        updated_at: timestamp(),
      });
    }
    case "schedule_followup":
      return scheduleFollowup(
        leadId,
        z.string().max(500).parse(input.reason),
        store,
      );
    case "escalate_to_human":
      return stopLead(
        leadId,
        "Escalated",
        z.string().max(500).parse(input.reason),
        store,
      );
    case "mark_opt_out":
      return stopLead(
        leadId,
        "Opted out",
        "Prospect requested no further communication",
        store,
      );
    default:
      return { error: "Unknown tool; no action performed" };
  }
}
