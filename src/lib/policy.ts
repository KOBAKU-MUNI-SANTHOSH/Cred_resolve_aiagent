import type { Lead } from "./types";
export const STOP_STAGES = ["Opted out", "Lost", "Escalated", "Demo booked"];
export function confirmsExactSlot(
  text: string,
  slot: unknown,
  now = new Date(),
) {
  if (typeof slot !== "string" || !/\b(?:confirm|yes|book)\b/i.test(text))
    return false;
  const target = new Date(slot);
  if (Number.isNaN(target.getTime())) return false;
  if (text.includes(target.toISOString())) return true;
  const local = new Date(target.getTime() + 19800000);
  const today = new Date(now.getTime() + 19800000);
  const date = local.toISOString().slice(0, 10);
  const tomorrow = new Date(today.getTime() + 86400000)
    .toISOString()
    .slice(0, 10);
  const dateMatches =
    text.includes(date) ||
    (/\btomorrow\b/i.test(text) && date === tomorrow) ||
    (/\btoday\b/i.test(text) && date === today.toISOString().slice(0, 10));
  if (!dateMatches) return false;
  const times = [
    ...text.matchAll(
      /\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/gi,
    ),
  ];
  return times.some((match) => {
    const hour = match[3]
      ? (Number(match[1]) % 12) + (match[3].toLowerCase() === "pm" ? 12 : 0)
      : Number(match[4]);
    const minute = Number(match[2] || match[5] || 0);
    return hour === local.getUTCHours() && minute === local.getUTCMinutes();
  });
}
export function detectsOptOut(text: string) {
  return (
    (/^\s*(?:please\s+)?stop(?:\s+(?:now|immediately))?[\s.!]*$/i.test(text) ||
      /\b(stop\s+(?:(?:all|the|your)\s+)?(?:messaging|contacting|calling|sending|communication|emails?|messages?)|unsubscribe|opt[ -]?out|do(?:n['’]t| not)\s+(?:contact|message|call|email)|no (?:further|more) (?:communication|contact|messages)|remove me)\b/i.test(
        text,
      )) &&
    !/\b(?:don't|do not) stop\b/i.test(text)
  );
}
export function detectsDisinterest(text: string) {
  return /\b(not interested|no longer interested|close (?:this|my) (?:enquiry|inquiry))\b/i.test(
    text,
  );
}
export function needsHuman(text: string) {
  return /\b(speak (?:to|with) (?:a |an )?(?:human|person|specialist)|human (?:agent|representative)|lawsuit|sue you|formal complaint)\b/i.test(
    text,
  );
}
export function hasContradiction(text: string, facts: Record<string, string>) {
  if (
    /\b(bank|nbfc|lender)\b/i.test(text) &&
    /\b(?:we (?:are not|aren['’]t)|not a|do not|don['’]t)\s+(?:a\s+)?(?:bank|nbfc|lend|lender)/i.test(
      text,
    )
  )
    return "Could you clarify whether your organisation is a lender or a service provider? I want to recommend the right workflow.";
  const volume = text.match(
    /\b([\d,]+)\s*(?:accounts|loans|borrowers)\b/i,
  )?.[1];
  const old = facts.portfolio?.match(/[\d,]+/)?.[0];
  if (
    volume &&
    old &&
    volume.replaceAll(",", "") !== old.replaceAll(",", "") &&
    !/\b(?:update|correction|actually|now|grew|changed)\b/i.test(text)
  )
    return `Earlier you mentioned ${facts.portfolio}; now I see ${volume} accounts. Which figure should I use?`;
  return "";
}
export function groundedReply(text: string): { ok: boolean; reason: string } {
  if (
    /(?:₹|\$|\bINR\s*|\bUSD\s*|\bRs\.?\s*)\d/i.test(text) ||
    /\b\d[\d,]*(?:\.\d+)?\s*(?:rupees|dollars)\b/i.test(text)
  )
    return { ok: false, reason: "Unsupported monetary quote" };
  if (
    /\b(?:we|credresolve|our (?:platform|product|service))\s+(?:will\s+)?guarantee(?:s)?\b/i.test(
      text,
    ) ||
    /\bguaranteed\s+(?:recover|results|returns|compliance|savings)/i.test(text)
  )
    return { ok: false, reason: "Unsupported guarantee" };
  if (
    /\b(?:approved|authorised|authorized|offer(?:ing)?|give|grant)\s+(?:you\s+|a\s+)?\d+\s*%\s*(?:off|discount)/i.test(
      text,
    )
  )
    return { ok: false, reason: "Unauthorised discount" };
  return { ok: true, reason: "" };
}
export function removeUnavailableSlotClaims(text: string, slots: string[]) {
  const availableTimes = new Set(
    slots.map((slot) => {
      const local = new Date(new Date(slot).getTime() + 19800000);
      return `${local.getUTCHours()}:${local.getUTCMinutes()}`;
    }),
  );
  const sentences = text.split(/(?<=[.!?])\s+/);
  let changed = false;
  const retained = sentences.filter((sentence) => {
    if (!/\b(?:slot|opening|available|book|tomorrow|meet|discovery)\b/i.test(sentence))
      return true;
    const times = [...sentence.matchAll(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/gi)];
    const invalid = times.some((match) => {
      const hour = (Number(match[1]) % 12) + (match[3].toLowerCase() === "pm" ? 12 : 0);
      return !availableTimes.has(`${hour}:${Number(match[2] || 0)}`);
    });
    if (invalid) changed = true;
    return !invalid;
  });
  return changed
    ? `${retained.join(" ")} Please choose an available time in the booking panel; your reservation is confirmed only when you receive a confirmation ID.`.trim()
    : text;
}
export function qualificationScore(facts: Record<string, string>) {
  const weights: Record<string, number> = {
    role: 15,
    portfolio: 20,
    challenge: 25,
    timeline: 15,
    decision_maker: 15,
    current_channels: 10,
  };
  return Object.entries(weights).reduce(
    (score, [key, weight]) => score + (facts[key]?.trim() ? weight : 0),
    0,
  );
}
export function isWithinHours(now: Date, timezone = "Asia/Kolkata") {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
  return hour >= 9 && hour < 18;
}
export function nextBusinessTime(now: Date, timezone = "Asia/Kolkata") {
  let next = new Date(now);
  for (let i = 0; i < 48 && !isWithinHours(next, timezone); i++)
    next = new Date(next.getTime() + 3600000);
  return next;
}
export function followupEligibility(lead: Lead, attempts: number) {
  if (!lead.synthetic) return "Only synthetic recipients are permitted";
  if (!lead.consent) return "No consent or opted out";
  if (STOP_STAGES.includes(lead.stage)) return `Lead stage: ${lead.stage}`;
  if (attempts >= 3) return "Three unanswered attempts reached";
  if (lead.preferred_channel === "web")
    return "No outbound simulator channel selected";
  return "";
}
