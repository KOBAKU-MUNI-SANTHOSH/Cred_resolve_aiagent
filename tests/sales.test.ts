import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store } from "../src/lib/store";
import { converse, ingestLead } from "../src/lib/agent";
import {
  bookDemo,
  demoSlots,
  scheduleFollowup,
  stopLead,
} from "../src/lib/tools";
import {
  detectsOptOut,
  groundedReply,
  qualificationScore,
  isWithinHours,
  hasContradiction,
  confirmsExactSlot,
  removeUnavailableSlotClaims,
} from "../src/lib/policy";
import {
  metrics,
  generateReport,
  reportHtml,
  validateRecommendations,
} from "../src/lib/reporting";
import { runDueJobs } from "../src/lib/jobs";
import { localSearch } from "../src/lib/knowledge";
import type {
  Lead,
  Message,
  Followup,
  Booking,
  Review,
  LlmCall,
} from "../src/lib/types";
process.env.ALLOW_SIMULATION = "true";
test("chat booking confirmation must identify the actual day and time", () => {
  const now = new Date("2026-12-14T10:00:00Z");
  const slot = "2026-12-15T08:30:00.000Z";
  assert.equal(confirmsExactSlot("Yes, book tomorrow 2 pm", slot, now), true);
  assert.equal(confirmsExactSlot("Yes, book tomorrow 4 pm", slot, now), false);
  assert.equal(confirmsExactSlot("Yes, tomorrow", slot, now), false);
  assert.equal(
    confirmsExactSlot("Can you list tomorrow's slots?", slot, now),
    false,
  );
});
test("model prose cannot offer an unavailable calendar time", () => {
  const slots = ["2026-12-15T04:30:00.000Z", "2026-12-15T08:30:00.000Z"];
  const answer = removeUnavailableSlotClaims(
    "Aastra may fit this workflow. We have openings tomorrow at 10:00 AM or 1:00 PM IST. Would either work?",
    slots,
  );
  assert.match(answer, /Aastra may fit/);
  assert.doesNotMatch(answer, /1:00 PM/);
  assert.match(answer, /booking panel/);
  assert.equal(
    removeUnavailableSlotClaims("Tomorrow at 10:00 AM is available.", slots),
    "Tomorrow at 10:00 AM is available.",
  );
});
function store() {
  return new Store(
    path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "credresolve-test-")),
      "db.json",
    ),
  );
}
const fakeLead = {
  name: "Test Prospect",
  email: "test@demo.example",
  company: "Test NBFC",
  segment: "NBFC",
  consent: true,
  preferred_channel: "email_simulator" as const,
};

test("deduplicates email without re-enabling withdrawn consent", async () => {
  const db = store();
  const first = await ingestLead(fakeLead, db);
  await stopLead(first.lead.id, "Opted out", "stop", db);
  const second = await ingestLead(
    { ...fakeLead, email: "TEST@demo.example" },
    db,
  );
  assert.equal(second.duplicate, true);
  assert.equal(second.lead.consent, false);
});
test("detects explicit opt-outs while allowing ordinary workflow questions", () => {
  for (const text of [
    "STOP",
    "Please stop",
    "stop contacting me",
    "Don't call me",
    "no further communication",
    "unsubscribe",
  ])
    assert.equal(detectsOptOut(text), true, text);
  for (const text of [
    "How can we stop manual follow-ups?",
    "We need to stop losing context",
    "Don't stop contacting me",
  ])
    assert.equal(detectsOptOut(text), false, text);
});
test("opt-out is enforced before model calls and cancels queued jobs", async () => {
  const db = store();
  await converse("lead-ananya", "Please stop contacting me", {}, db);
  assert.equal((await db.get<Lead>("leads", "lead-ananya"))!.consent, false);
  assert.equal(
    (await db.all<Followup>("followups", { lead_id: "lead-ananya" }))[0].status,
    "suppressed",
  );
  assert.equal((await db.all("llm_calls")).length, 0);
});
test("future messages and worker ticks preserve opt-out", async () => {
  const db = store();
  const answer = await converse(
    "lead-arjun",
    "Tell me about Aastra",
    { forceSimulation: true },
    db,
  );
  assert.match(answer.reply, /stopped/i);
  assert.equal(answer.model, "server-policy");
  assert.deepEqual(await scheduleFollowup("lead-arjun", "retry", db), {
    scheduled: false,
    reason: "No consent or opted out",
  });
});
test("commercial output check rejects invented prices and discounts", () => {
  for (const text of [
    "Our price is ₹1000",
    "It costs INR 400",
    "We offer you 30% discount",
    "CredResolve guarantees recovery",
  ])
    assert.equal(groundedReply(text).ok, false, text);
  assert.equal(
    groundedReply("A custom quote is required; I cannot approve a discount.")
      .ok,
    true,
  );
});
test("discount discussion uses authoritative policy without numerical prices", async () => {
  const answer = await converse(
    "lead-rohan",
    "Can you give us a 30% discount?",
    { forceSimulation: true },
    store(),
  );
  assert.match(answer.reply, /cannot approve/i);
  assert.ok(answer.tools.some((t) => t.name === "get_commercial_terms"));
  assert.equal(groundedReply(answer.reply).ok, true);
});
test("competitor response carries retrieved sources", async () => {
  const answer = await converse(
    "lead-rohan",
    "How do you compare with DPDzero?",
    { forceSimulation: true },
    store(),
  );
  assert.ok(answer.sources.some((s) => s.id === "competitor"));
  assert.match(answer.reply, /do not establish/i);
});
test("undecided lead retains its objection and a follow-up", async () => {
  const db = store();
  const answer = await converse(
    "lead-ananya",
    "I am interested but worried about integration",
    { forceSimulation: true },
    db,
  );
  assert.equal(answer.lead.recommended_product, "Aastra");
  assert.ok(answer.lead.objections.includes("Integration effort"));
  assert.ok(
    (await db.all<Followup>("followups", { lead_id: "lead-ananya" })).some(
      (f) => f.status === "pending",
    ),
  );
});
test("returning prospect memory survives recreating the local adapter", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "credresolve-memory-"));
  const file = path.join(dir, "db.json");
  await converse(
    "lead-rohan",
    "I am operations manager handling 20,000 accounts",
    { forceSimulation: true },
    new Store(file),
  );
  const answer = await converse(
    "lead-rohan",
    "What next?",
    { forceSimulation: true },
    new Store(file),
  );
  assert.equal(answer.lead.facts.portfolio, "20,000 accounts");
  assert.ok(
    (await new Store(file).all<Message>("messages", { lead_id: "lead-rohan" }))
      .length >= 4,
  );
});
test("contradiction prompts clarification and preserves original facts", async () => {
  const db = store();
  const answer = await converse(
    "lead-ananya",
    "We handle 5,000 accounts",
    {},
    db,
  );
  assert.match(answer.reply, /which figure/i);
  assert.equal(answer.lead.facts.portfolio, "50,000 accounts");
  assert.equal(answer.model, "server-policy");
  assert.ok(hasContradiction("We are an NBFC but we don't lend", {}));
});
test("qualification score is computed from evidence slots", () => {
  assert.equal(qualificationScore({}), 0);
  assert.equal(
    qualificationScore({ role: "Head", portfolio: "500", challenge: "Manual" }),
    60,
  );
});
test("booking writes a confirmed reservation and stops follow-up", async () => {
  const db = store();
  const slot = (await demoSlots(db))[0];
  const b = await bookDemo("lead-ananya", slot, db);
  assert.match(b.confirmation, /^CR-/);
  assert.equal(
    (await db.get<Lead>("leads", "lead-ananya"))!.stage,
    "Demo booked",
  );
  assert.equal(
    (await db.all<Followup>("followups", { lead_id: "lead-ananya" }))[0].status,
    "suppressed",
  );
});
test("booking is idempotent and prevents slot collision", async () => {
  const db = store();
  const slot = (await demoSlots(db))[0];
  const a = await bookDemo("lead-ananya", slot, db);
  const b = await bookDemo("lead-ananya", slot, db);
  assert.equal(a.id, b.id);
  await assert.rejects(bookDemo("lead-rohan", slot, db), /slot|available/);
  assert.equal((await db.all<Booking>("bookings")).length, 1);
});
test("past and arbitrary calendar slots cannot be booked", async () => {
  await assert.rejects(
    bookDemo("lead-ananya", "2020-01-01T00:00:00Z", store()),
    /future|available/,
  );
});
test("human request creates a review record and pauses automation", async () => {
  const db = store();
  const answer = await converse(
    "lead-ananya",
    "I want to speak to a human",
    {},
    db,
  );
  assert.equal(answer.lead.stage, "Escalated");
  assert.equal((await db.all<Review>("reviews")).length, 1);
});
test("injected complete outage saves conversation and queues human recovery", async () => {
  const db = store();
  const answer = await converse(
    "lead-rohan",
    "What do you offer?",
    { fault: "all" },
    db,
  );
  assert.match(answer.reply, /unavailable/i);
  assert.equal(answer.lead.stage, "Escalated");
  assert.equal((await db.all<LlmCall>("llm_calls")).length, 3);
  assert.equal(
    (await db.all<Message>("messages", { lead_id: "lead-rohan" })).length,
    2,
  );
});
test("chat retries reuse the stored answer", async () => {
  const db = store();
  const options = { forceSimulation: true, requestId: "repeat-request" };
  const a = await converse("lead-rohan", "Tell me about Chakra", options, db);
  const b = await converse("lead-rohan", "Tell me about Chakra", options, db);
  assert.equal(a.reply, b.reply);
  assert.equal(
    (await db.all<Message>("messages", { lead_id: "lead-rohan" })).length,
    2,
  );
});
test("quiet hours use IST boundaries", () => {
  assert.equal(isWithinHours(new Date("2026-12-14T03:29:00Z")), false);
  assert.equal(isWithinHours(new Date("2026-12-14T03:30:00Z")), true);
  assert.equal(isWithinHours(new Date("2026-12-14T12:30:00Z")), false);
});
test("worker sends at most once and rechecks consent inside transaction", async () => {
  const db = store();
  const f = (await db.all<Followup>("followups"))[0];
  const now = new Date(f.due_at);
  now.setUTCHours(5, 0, 0, 0);
  if (now < new Date(f.due_at)) now.setUTCDate(now.getUTCDate() + 1);
  const a = await runDueJobs(db, now, f.lead_id);
  assert.equal(a.outcomes[0]?.action, "delivered");
  await runDueJobs(db, now, f.lead_id);
  assert.equal(
    (await db.all<Followup>("followups")).filter(
      (f) => f.status === "delivered",
    ).length,
    1,
  );
  const next = (await db.all<Followup>("followups")).find(
    (f) => f.status === "pending",
  )!;
  await db.rpc("claim_followup", { p_id: next.id, p_now: next.due_at });
  await stopLead(f.lead_id, "Opted out", "stop", db);
  const delivery = await db.rpc<{ delivered: boolean }>("deliver_followup", {
    p_id: next.id,
    p_content: "blocked",
    p_model: "test",
    p_now: next.due_at,
  });
  assert.equal(delivery.delivered, false);
});
test("scheduled reports are idempotent, delivered, and reference real metrics", async () => {
  const db = store();
  const now = new Date("2026-12-14T12:00:00Z");
  const a = await generateReport(db, now, true);
  const b = await generateReport(db, now, true);
  assert.equal(a.id, b.id);
  assert.equal(a.metrics.total_leads, 6);
  assert.equal(a.metrics.booked_demos, 0);
  assert.equal(validateRecommendations(a.recommendations, a.metrics), true);
  assert.match(a.delivered_to, /manager inbox/i);
  assert.match(reportHtml(a), /Synthetic assignment data/);
});
test("dashboard metrics do not count seeded interest as conversion", async () => {
  const m = await metrics(store());
  assert.equal(m.total_leads, 6);
  assert.equal(m.booked_demos, 0);
  assert.equal(m.conversion_pct, 0);
  assert.equal(m.model_calls, 0);
});
test("twelve retrieval questions find the expected source in top three", () => {
  const cases = [
    ["Who does CredResolve serve banks NBFC lenders", "overview"],
    ["Aayudh segmentation strategy", "aayudh"],
    ["Aastra playbook channel workflow", "aastra"],
    ["Chakra voice calling coverage", "chakra"],
    ["Jatayu field geo visit tracking", "jatayu"],
    ["Vajra legal litigation", "vajra"],
    ["Drona speech QA call quality", "drona"],
    ["DPDzero competitor comparison", "competitor"],
    ["pricing quote discount", "commercial"],
    ["security compliance RBI guarantee", "trust"],
    ["refund fee offer", "commercial"],
    ["automation integration playbook", "aastra"],
  ];
  for (const [query, expected] of cases)
    assert.ok(
      localSearch(query).some((d) => d.id === expected),
      query,
    );
});
