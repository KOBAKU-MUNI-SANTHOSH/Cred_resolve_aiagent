import { NextRequest, NextResponse } from "next/server";
import Papa from "papaparse";
import { z } from "zod";
import {
  authorized,
  COOKIE,
  createSession,
  passwordMatches,
  sameOrigin,
  schedulerAuthorized,
} from "@/lib/auth";
import { db, storageMode, uid, audit } from "@/lib/store";
import { ingestLead, converse } from "@/lib/agent";
import { bookDemo, demoSlots, scheduleFollowup } from "@/lib/tools";
import { metrics, generateReport, reportHtml } from "@/lib/reporting";
import { runDueJobs } from "@/lib/jobs";
import { primaryModel, fallbackModel } from "@/lib/model";
import { nextBusinessTime } from "@/lib/policy";
import type {
  Lead,
  Message,
  Booking,
  Followup,
  AuditEvent,
  LlmCall,
  Report,
  Review,
  Knowledge,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const leadSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .email()
    .max(200)
    .transform((s) => s.toLowerCase()),
  company: z.string().trim().min(2).max(150),
  segment: z.enum(["Bank", "NBFC", "Fintech", "ARC", "Other"]),
  consent: z.boolean(),
  preferred_channel: z.enum(["web", "email_simulator", "whatsapp_simulator"]),
});
const response = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const loginAttempts = new Map<string, { count: number; reset: number }>();
function localDevelopment() {
  return (
    !process.env.VERCEL &&
    process.env.NODE_ENV !== "production" &&
    !process.env.DEMO_PASSWORD
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const route = (await context.params).path.join("/");
  try {
    if (route === "session")
      return response({
        authenticated: authorized(request) || localDevelopment(),
        local_development: localDevelopment(),
        storage: storageMode(),
        model_configured: !!process.env.GEMINI_API_KEY,
        simulation_enabled: process.env.ALLOW_SIMULATION === "true",
        primary_model: primaryModel(),
        fallback_model: fallbackModel(),
      });
    if (!authorized(request) && !localDevelopment())
      return response({ error: "Operator login required" }, 401);
    if (route === "workspace") {
      const [
        leads,
        bookings,
        followups,
        events,
        calls,
        reports,
        reviews,
        summary,
        docs,
      ] = await Promise.all([
        db.all<Lead>("leads"),
        db.all<Booking>("bookings"),
        db.all<Followup>("followups"),
        db.all<AuditEvent>("events"),
        db.all<LlmCall>("llm_calls"),
        db.all<Report>("reports"),
        db.all<Review>("reviews"),
        metrics(),
        db.all<Knowledge>("knowledge"),
      ]);
      return response({
        leads,
        bookings,
        followups,
        events: events.slice(-100).reverse(),
        calls: calls.slice(-100).reverse(),
        reports: reports.reverse(),
        reviews,
        metrics: summary,
        knowledge_count: docs.length,
      });
    }
    if (route.startsWith("leads/")) {
      const id = route.split("/")[1];
      const lead = await db.get<Lead>("leads", id);
      if (!lead) return response({ error: "Lead not found" }, 404);
      return response({
        lead,
        messages: await db.all<Message>("messages", { lead_id: id }),
        bookings: await db.all<Booking>("bookings", { lead_id: id }),
        events: (await db.all<AuditEvent>("events", { lead_id: id })).reverse(),
      });
    }
    if (route === "slots")
      return response({ slots: await demoSlots(), timezone: "Asia/Kolkata" });
    if (route.startsWith("reports/")) {
      const report = await db.get<Report>("reports", route.split("/")[1]);
      if (!report) return response({ error: "Report not found" }, 404);
      return new NextResponse(reportHtml(report), {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": `attachment; filename="credresolve-report-${report.id.slice(0, 12)}.html"`,
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'",
          "Cache-Control": "no-store",
        },
      });
    }
    return response({ error: "Route not found" }, 404);
  } catch (error) {
    return failure(error);
  }
}
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const route = (await context.params).path.join("/");
  try {
    if (route === "jobs/tick") {
      if (!schedulerAuthorized(request))
        return response({ error: "Invalid scheduler token" }, 401);
      return response(await runDueJobs());
    }
    if (!sameOrigin(request))
      return response({ error: "Cross-origin write blocked" }, 403);
    if (Number(request.headers.get("content-length") || "0") > 150000)
      return response({ error: "Request too large" }, 413);
    const raw = await request.text();
    if (raw.length > 150000)
      return response({ error: "Request too large" }, 413);
    const body = raw ? JSON.parse(raw) : {};
    if (route === "auth") {
      const password = z.string().max(300).parse(body.password);
      const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0] || "local";
      const entry = loginAttempts.get(ip);
      if (entry && entry.reset > Date.now() && entry.count >= 8)
        return response(
          { error: "Too many attempts. Try again in 15 minutes." },
          429,
        );
      if (!passwordMatches(password)) {
        loginAttempts.set(ip, {
          count: entry && entry.reset > Date.now() ? entry.count + 1 : 1,
          reset:
            entry && entry.reset > Date.now()
              ? entry.reset
              : Date.now() + 900000,
        });
        return response(
          {
            error:
              "Incorrect operator password or missing server configuration",
          },
          401,
        );
      }
      loginAttempts.delete(ip);
      const result = response({ success: true });
      result.cookies.set(COOKIE, createSession(), {
        httpOnly: true,
        secure: !!process.env.VERCEL,
        sameSite: "strict",
        path: "/",
        maxAge: 43200,
      });
      return result;
    }
    if (!authorized(request) && !localDevelopment())
      return response({ error: "Operator login required" }, 401);
    if (route === "logout") {
      const result = response({ success: true });
      result.cookies.delete(COOKIE);
      return result;
    }
    if (route === "leads")
      return response(await ingestLead(leadSchema.parse(body)), 201);
    if (route === "leads/import") {
      const csv = z.string().min(1).max(100000).parse(body.csv);
      const parsed = Papa.parse<Record<string, string>>(csv, {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (h) => h.trim().toLowerCase(),
      });
      if (parsed.data.length > 100)
        return response(
          { error: "Import at most 100 synthetic leads at a time" },
          400,
        );
      const results = [];
      for (let i = 0; i < parsed.data.length; i++) {
        const row = parsed.data[i];
        try {
          const valid = leadSchema.parse({
            ...row,
            consent: ["true", "yes", "1"].includes(row.consent?.toLowerCase()),
            preferred_channel: row.preferred_channel || "email_simulator",
          });
          const added = await ingestLead(valid);
          results.push({
            row: i + 2,
            status: added.duplicate ? "duplicate" : "added",
            lead_id: added.lead.id,
          });
        } catch (error) {
          results.push({
            row: i + 2,
            status: "rejected",
            error:
              error instanceof z.ZodError
                ? error.issues
                    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
                    .join("; ")
                : "Invalid row",
          });
        }
      }
      return response({
        results,
        parser_errors: parsed.errors.map((e) => e.message),
      });
    }
    if (route === "chat") {
      const input = z
        .object({
          lead_id: z.string().min(1),
          message: z.string().trim().min(1).max(4000),
          request_id: z.uuid(),
          fault: z.enum(["none", "primary", "all"]).default("none"),
        })
        .parse(body);
      return response(
        await converse(input.lead_id, input.message, {
          requestId: input.request_id,
          fault: input.fault,
        }),
      );
    }
    if (route === "bookings") {
      const input = z
        .object({ lead_id: z.string(), slot: z.iso.datetime() })
        .parse(body);
      return response(await bookDemo(input.lead_id, input.slot));
    }
    if (route === "followups/schedule") {
      const input = z.object({ lead_id: z.string() }).parse(body);
      return response(
        await scheduleFollowup(
          input.lead_id,
          "Operator requested a contextual follow-up",
        ),
      );
    }
    if (route === "followups/run") {
      const input = z
        .object({
          lead_id: z.string().optional(),
          fast_forward: z.boolean().default(false),
        })
        .parse(body);
      if (!input.fast_forward) return response(await runDueJobs());
      if (!input.lead_id)
        return response(
          { error: "Choose a synthetic lead for time simulation" },
          400,
        );
      const lead = await db.get<Lead>("leads", input.lead_id);
      if (!lead?.synthetic)
        return response(
          { error: "Time simulation is restricted to synthetic leads" },
          400,
        );
      const job = (await db.all<Followup>("followups", { lead_id: lead.id }))
        .filter((f) => f.status === "pending")
        .sort((a, b) => a.due_at.localeCompare(b.due_at))[0];
      if (!job)
        return response({ error: "This lead has no pending follow-up" }, 400);
      const now = nextBusinessTime(new Date(job.due_at), lead.timezone);
      await audit(
        "demo_clock",
        "Fast-forwarded only this synthetic lead's worker evaluation",
        lead.id,
        { simulated_now: now.toISOString() },
      );
      return response(await runDueJobs(db, now, lead.id));
    }
    if (route === "reports") return response(await generateReport());
    if (route === "reviews") {
      const input = z
        .object({
          id: z.string(),
          status: z.enum(["correct", "incorrect"]),
          note: z.string().max(1000),
        })
        .parse(body);
      const review = await db.patch<Review>("reviews", input.id, {
        status: input.status,
        note: input.note,
      });
      await audit(
        "review_labelled",
        `Human review: ${input.status}`,
        review.lead_id,
        { review_id: review.id, note: input.note },
      );
      return response(review);
    }
    return response({ error: "Route not found" }, 404);
  } catch (error) {
    return failure(error);
  }
}
function failure(error: unknown) {
  const requestId = uid();
  console.error(
    JSON.stringify({
      request_id: requestId,
      error: error instanceof Error ? error.message : "Unknown error",
    }),
  );
  if (error instanceof z.ZodError)
    return response(
      {
        error: error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; "),
        request_id: requestId,
      },
      400,
    );
  if (error instanceof SyntaxError)
    return response(
      { error: "Invalid JSON request", request_id: requestId },
      400,
    );
  const message = error instanceof Error ? error.message : "Request failed";
  const safe = message
    .replace(process.env.GEMINI_API_KEY || "__never_match__", "[redacted]")
    .replace(
      process.env.SUPABASE_SERVICE_ROLE_KEY || "__never_match__",
      "[redacted]",
    );
  return response(
    { error: safe.slice(0, 350), request_id: requestId },
    /not found/i.test(message)
      ? 404
      : /slot|duplicate|already|choose|available|Configure Supabase/i.test(
            message,
          )
        ? 409
        : 500,
  );
}
