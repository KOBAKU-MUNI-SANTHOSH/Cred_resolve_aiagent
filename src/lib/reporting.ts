import { z } from "zod";
import { db, Store, timestamp, uid, audit } from "./store";
import { callModel, primaryModel } from "./model";
import type {
  Lead,
  Message,
  Booking,
  Followup,
  LlmCall,
  Metrics,
  Report,
} from "./types";
export function percentile(values: number[], p: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)];
}
const countBy = (values: string[]) =>
  values
    .filter(Boolean)
    .reduce<
      Record<string, number>
    >((acc, key) => ({ ...acc, [key]: (acc[key] || 0) + 1 }), {});
const round = (n: number, digits = 2) => Number(n.toFixed(digits));
export async function metrics(store = db): Promise<Metrics> {
  const [leads, messages, bookings, followups, calls] = await Promise.all([
    store.all<Lead>("leads"),
    store.all<Message>("messages"),
    store.all<Booking>("bookings"),
    store.all<Followup>("followups"),
    store.all<LlmCall>("llm_calls"),
  ]);
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const qualified = leads.filter(
    (l) => l.score >= 55 || l.stage === "Demo booked",
  ).length;
  const estimated = calls.reduce((n, c) => n + Number(c.estimated_cost_usd), 0);
  const delivered = followups.filter((f) => f.status === "delivered");
  const contacted = new Set(delivered.map((f) => f.lead_id));
  const followupBookings = confirmed.filter((b) =>
    delivered.some(
      (f) =>
        f.lead_id === b.lead_id &&
        f.delivered_at &&
        f.delivered_at < b.created_at,
    ),
  ).length;
  return {
    total_leads: leads.length,
    qualified_leads: qualified,
    booked_demos: confirmed.length,
    conversion_pct: leads.length
      ? round((confirmed.length / leads.length) * 100)
      : 0,
    opted_out: leads.filter((l) => l.stage === "Opted out").length,
    escalated: leads.filter((l) => l.stage === "Escalated").length,
    messages: messages.length,
    followups_delivered: delivered.length,
    followups_suppressed: followups.filter((f) => f.status === "suppressed")
      .length,
    followup_bookings: followupBookings,
    followup_conversion_pct: contacted.size
      ? round((followupBookings / contacted.size) * 100)
      : 0,
    model_calls: calls.length,
    failure_pct: calls.length
      ? round((calls.filter((c) => !c.success).length / calls.length) * 100)
      : 0,
    latency_p50_ms: percentile(
      calls.filter((c) => c.success).map((c) => c.latency_ms),
      0.5,
    ),
    latency_p95_ms: percentile(
      calls.filter((c) => c.success).map((c) => c.latency_ms),
      0.95,
    ),
    estimated_cost_usd: round(estimated, 6),
    actual_cost_usd: calls.every((c) => c.actual_cost_usd !== null)
      ? round(
          calls.reduce((n, c) => n + Number(c.actual_cost_usd), 0),
          6,
        )
      : null,
    total_tokens: calls.reduce(
      (n, c) => n + c.input_tokens + c.output_tokens,
      0,
    ),
    cost_per_qualified_usd: qualified ? round(estimated / qualified, 6) : null,
    cost_per_demo_usd: confirmed.length
      ? round(estimated / confirmed.length, 6)
      : null,
    stages: countBy(leads.map((l) => l.stage)),
    products: countBy(leads.map((l) => l.recommended_product)),
    objections: countBy(leads.flatMap((l) => l.objections)),
    lost_reasons: countBy(leads.map((l) => l.lost_reason)),
  };
}
export function validateRecommendations(
  items: { text: string; metric: string; value: number }[],
  data: Metrics,
) {
  return items.every(
    (item) =>
      typeof data[item.metric as keyof Metrics] === "number" &&
      Number(data[item.metric as keyof Metrics]) === item.value,
  );
}
export function validNarrative(text: string, data: Metrics) {
  const allowed = new Set(
    Object.values(data)
      .filter((v) => typeof v === "number")
      .flatMap((v) => [String(v), Number(v).toFixed(2)]),
  );
  return (text.match(/\d+(?:\.\d+)?/g) ?? []).every((number) =>
    allowed.has(number),
  );
}
export async function generateReport(
  store = db,
  now = new Date(),
  automatic = false,
) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const reportDate = automatic ? day : `${day}:snapshot:${uid().slice(0, 8)}`;
  const existing = (
    await store.all<Report>("reports", { report_date: reportDate })
  )[0];
  if (existing) return existing;
  const data = await metrics(store);
  const previous = (await store.all<Report>("reports"))
    .filter((r) => r.created_at < now.toISOString())
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  let narrative = `This synthetic prospect dataset contains ${data.total_leads} leads and ${data.booked_demos} confirmed discovery ${data.booked_demos === 1 ? "booking" : "bookings"}. ${data.qualified_leads} leads meet the qualification threshold. These are demo outcomes, not revenue or recovered debt.`;
  let recommendations: Report["recommendations"] = [
    {
      text: "Prioritise qualified prospects with unresolved objections for a scoped discovery conversation.",
      metric: "qualified_leads",
      value: data.qualified_leads,
    },
    {
      text: "Review handoffs and preserve conversation context before a specialist takes over.",
      metric: "escalated",
      value: data.escalated,
    },
    {
      text: "Audit suppressed outreach to confirm that opt-outs and frequency limits remain effective.",
      metric: "followups_suppressed",
      value: data.followups_suppressed,
    },
  ];
  let mode = "deterministic metrics fallback";
  if (process.env.GEMINI_API_KEY) {
    try {
      const response = await callModel(
        {
          model: primaryModel(),
          contents: `Write a short management summary for this SYNTHETIC B2B sales demo. Current cumulative metrics: ${JSON.stringify(data)}. Previous snapshot: ${previous ? JSON.stringify(previous.metrics) : "none"}. Do not invent changes or causality. Return JSON {"narrative":"...","recommendations":[{"text":"action","metric":"exact numeric metric key","value":exact_current_value}]}. Include three recommendations. Every number in the narrative must be an exact current metric value. State that conversion means confirmed demo booking, not revenue.`,
          config: {
            responseMimeType: "application/json",
            temperature: 0.2,
            maxOutputTokens: 1000,
          },
        },
        "management_report",
        null,
        store,
      );
      const parsed = z
        .object({
          narrative: z.string().min(1).max(2000),
          recommendations: z
            .array(
              z.object({
                text: z.string().max(400),
                metric: z.string(),
                value: z.number(),
              }),
            )
            .min(3)
            .max(5),
        })
        .parse(JSON.parse(response.text || ""));
      if (
        !validateRecommendations(parsed.recommendations, data) ||
        !validNarrative(parsed.narrative, data)
      )
        throw new Error("Report numbers did not match database metrics");
      narrative = parsed.narrative;
      recommendations = parsed.recommendations as Report["recommendations"];
      mode = "Gemini narrative with validated metric references";
    } catch (error) {
      await audit(
        "report_fallback",
        error instanceof Error
          ? error.message.slice(0, 300)
          : "Report generation failed",
        null,
        {},
        store,
      );
    }
  }
  const report: Report = {
    id: automatic ? `daily-${day}` : uid(),
    report_date: reportDate,
    metrics: data,
    narrative,
    recommendations,
    generation_mode: mode,
    delivered_to: "In-app manager inbox",
    created_at: now.toISOString(),
  };
  try {
    await store.insert("reports", report);
  } catch (error) {
    const concurrent = (
      await store.all<Report>("reports", { report_date: reportDate })
    )[0];
    if (concurrent) return concurrent;
    throw error;
  }
  await audit(
    "report_delivered",
    `${automatic ? "Scheduled daily" : "On-demand"} report delivered to manager inbox`,
    null,
    { report_id: report.id, automatic, mode },
    store,
  );
  return report;
}
function escapeHtml(value: unknown) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}
export function reportHtml(report: Report) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>CredResolve management report</title><style>body{font:16px system-ui;max-width:900px;margin:60px auto;color:#252738;padding:24px}h1{color:#7654db}table{border-collapse:collapse;width:100%}td,th{padding:12px;text-align:left;border-bottom:1px solid #ddd}small{color:#777}li{margin:16px 0}</style><h1>CredResolve sales intelligence</h1><p>Management report · ${escapeHtml(report.created_at)}</p><p><strong>Synthetic assignment data. Conversion = confirmed demo booking.</strong></p><p>${escapeHtml(report.narrative)}</p><table><tr><th>Metric</th><th>Value</th></tr>${Object.entries(
    report.metrics,
  )
    .filter(([, value]) => typeof value === "number" || value === null)
    .map(
      ([key, value]) =>
        `<tr><td>${escapeHtml(key.replaceAll("_", " "))}</td><td>${value === null ? "Not available" : escapeHtml(value)}</td></tr>`,
    )
    .join(
      "",
    )}</table><h2>Recommended actions</h2><ol>${report.recommendations.map((r) => `<li>${escapeHtml(r.text)} <small>[${escapeHtml(r.metric)} = ${escapeHtml(r.value)}]</small></li>`).join("")}</ol><p><small>${escapeHtml(report.generation_mode)}. ${escapeHtml(report.delivered_to)}. Model cost estimates use published paid rates; free-tier expenditure is shown separately. Latency is measured per model call.</small></p></html>`;
}
