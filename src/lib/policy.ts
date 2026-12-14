import type { Lead } from "./types";
export const STOP_STAGES = ["Opted out", "Lost", "Escalated", "Demo booked"];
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
