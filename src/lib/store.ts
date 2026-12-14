import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { knowledge } from "./knowledge";
import { seedData } from "./seed-data";
import type {
  Table,
  Row,
  Lead,
  Booking,
  Followup,
  Message,
  AuditEvent,
} from "./types";

type LocalData = Record<Table, Record<string, unknown>[]>;
export const uid = () => crypto.randomUUID();
export const timestamp = () => new Date().toISOString();
export function storageMode() {
  return process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? "supabase"
    : "local";
}
export class Store {
  private client: SupabaseClient | null;
  private file: string;
  constructor(file?: string) {
    this.file = file ?? path.join(process.cwd(), ".data", "workspace.json");
    this.client =
      !file && storageMode() === "supabase"
        ? createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!,
            { auth: { persistSession: false, autoRefreshToken: false } },
          )
        : null;
  }
  private local<T>(fn: (data: LocalData) => T, write = false): T {
    if (!this.client && process.env.VERCEL && !process.env.TEST_LOCAL_STORE)
      throw new Error(
        "Configure Supabase before using the deployed application. Ephemeral local storage is disabled on Vercel.",
      );
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    let data: LocalData;
    if (fs.existsSync(this.file))
      data = JSON.parse(fs.readFileSync(this.file, "utf8"));
    else {
      const seed = seedData();
      data = {
        leads: seed.leads,
        messages: seed.messages,
        followups: seed.followups,
        knowledge,
        bookings: [],
        events: [],
        llm_calls: [],
        reports: [],
        reviews: [],
      } as unknown as LocalData;
    }
    const result = fn(data);
    if (write || !fs.existsSync(this.file)) {
      const temp = this.file + ".tmp";
      fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
      fs.renameSync(temp, this.file);
    }
    return structuredClone(result);
  }
  async all<T extends Row>(
    table: Table,
    filters: Record<string, unknown> = {},
  ): Promise<T[]> {
    if (this.client) {
      const { data, error } = await this.client
        .from(table)
        .select("*")
        .match(filters)
        .order("created_at", { ascending: true });
      if (error) throw new Error(`Database ${table}: ${error.message}`);
      return (data ?? []) as T[];
    }
    return this.local(
      (data) =>
        data[table].filter((row) =>
          Object.entries(filters).every(([k, v]) => row[k] === v),
        ) as unknown as T[],
    );
  }
  async get<T extends Row>(table: Table, id: string): Promise<T | null> {
    if (this.client) {
      const { data, error } = await this.client
        .from(table)
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data as T | null;
    }
    return this.local(
      (data) =>
        (data[table].find((row) => row.id === id) ??
          null) as unknown as T | null,
    );
  }
  async insert<T extends Row>(
    table: Table,
    row: T,
    ignoreDuplicate = false,
  ): Promise<T> {
    if (this.client) {
      const { data, error } = ignoreDuplicate
        ? await this.client
            .from(table)
            .upsert(row, { onConflict: "id", ignoreDuplicates: true })
            .select()
            .maybeSingle()
        : await this.client.from(table).insert(row).select().single();
      if (error) throw new Error(error.message);
      return (data ?? row) as T;
    }
    return this.local((data) => {
      const existing = data[table].find((r) => r.id === row.id);
      if (existing) {
        if (ignoreDuplicate) return existing as unknown as T;
        throw new Error("Duplicate record");
      }
      if (
        table === "leads" &&
        data.leads.some((r) => r.email === (row as Lead).email)
      )
        throw new Error("A lead with this email already exists");
      if (
        table === "followups" &&
        data.followups.some(
          (r) => r.idempotency_key === (row as Followup).idempotency_key,
        )
      )
        throw new Error("Follow-up already scheduled");
      if (
        table === "reports" &&
        data.reports.some(
          (r) =>
            r.report_date === (row as { report_date?: string }).report_date,
        )
      )
        throw new Error("Report already exists for this date");
      data[table].push(row as unknown as Record<string, unknown>);
      return row;
    }, true);
  }
  async patch<T extends Row>(
    table: Table,
    id: string,
    changes: Partial<T>,
  ): Promise<T> {
    if (this.client) {
      const { data, error } = await this.client
        .from(table)
        .update(changes as Record<string, unknown>)
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as T;
    }
    return this.local((data) => {
      const index = data[table].findIndex((r) => r.id === id);
      if (index < 0) throw new Error("Record not found");
      data[table][index] = { ...data[table][index], ...changes };
      return data[table][index] as unknown as T;
    }, true);
  }
  async rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
    if (this.client) {
      const { data, error } = await this.client.rpc(name, args);
      if (error) throw new Error(error.message);
      return data as T;
    }
    return this.local((data) => {
      const lead = data.leads.find(
        (l) => l.id === args.p_lead_id,
      ) as unknown as Lead | undefined;
      if (name === "book_demo") {
        if (!lead) throw new Error("Lead not found");
        if (["Opted out", "Lost", "Escalated"].includes(lead.stage))
          throw new Error("This lead is not available for booking");
        const existing = data.bookings.find(
          (b) => b.lead_id === lead.id && b.status === "confirmed",
        );
        if (existing) return existing as T;
        if (
          data.bookings.some(
            (b) => b.slot === args.p_slot && b.status === "confirmed",
          )
        )
          throw new Error("This slot is no longer available");
        const booking: Booking = {
          id: uid(),
          lead_id: lead.id,
          slot: String(args.p_slot),
          confirmation: "CR-" + uid().slice(0, 8).toUpperCase(),
          status: "confirmed",
          created_at: timestamp(),
        };
        data.bookings.push(booking as unknown as Record<string, unknown>);
        Object.assign(lead, {
          stage: "Demo booked",
          next_step: "Attend confirmed discovery session",
          updated_at: timestamp(),
        });
        for (const f of data.followups)
          if (
            f.lead_id === lead.id &&
            ["pending", "processing"].includes(String(f.status))
          )
            Object.assign(f, {
              status: "suppressed",
              reason: "Demo already booked",
            });
        return booking as T;
      }
      if (name === "stop_lead") {
        if (!lead) throw new Error("Lead not found");
        const stage = String(args.p_stage);
        if (!["Opted out", "Lost", "Escalated"].includes(stage))
          throw new Error("Invalid stop stage");
        Object.assign(lead, {
          stage,
          ...(stage === "Opted out" ? { consent: false } : {}),
          next_step:
            stage === "Opted out"
              ? "Communication blocked across all channels"
              : String(args.p_reason),
          ...(stage === "Lost" ? { lost_reason: String(args.p_reason) } : {}),
          updated_at: timestamp(),
        });
        for (const f of data.followups)
          if (
            f.lead_id === lead.id &&
            ["pending", "processing"].includes(String(f.status))
          )
            Object.assign(f, {
              status: "suppressed",
              reason: String(args.p_reason),
            });
        return lead as T;
      }
      if (name === "claim_followup") {
        const f = data.followups.find((f) => f.id === args.p_id) as unknown as
          | Followup
          | undefined;
        if (
          !f ||
          f.due_at > String(args.p_now) ||
          !["pending", "processing"].includes(f.status)
        )
          return null as T;
        if (
          f.status === "processing" &&
          f.claimed_at &&
          new Date(String(args.p_now)).getTime() -
            new Date(f.claimed_at).getTime() <
            120000
        )
          return null as T;
        f.status = "processing";
        f.claimed_at = String(args.p_now);
        return f as T;
      }
      if (name === "deliver_followup") {
        const f = data.followups.find((f) => f.id === args.p_id) as unknown as
          | Followup
          | undefined;
        if (!f || f.status !== "processing")
          return {
            delivered: false,
            reason: "Job not claimed or already completed",
          } as T;
        const recipient = data.leads.find(
          (l) => l.id === f.lead_id,
        ) as unknown as Lead | undefined;
        const now = String(args.p_now);
        const reason =
          !recipient || !recipient.consent
            ? "No consent or opted out"
            : ["Opted out", "Lost", "Escalated", "Demo booked"].includes(
                  recipient.stage,
                )
              ? "Lead is no longer eligible"
              : data.followups.some(
                    (other) =>
                      other.lead_id === f.lead_id &&
                      other.status === "delivered" &&
                      other.delivered_at &&
                      new Date(now).getTime() -
                        new Date(String(other.delivered_at)).getTime() <
                        86400000,
                  )
                ? "Daily frequency cap"
                : "";
        if (reason) {
          f.status = "suppressed";
          f.reason = reason;
          return { delivered: false, reason } as T;
        }
        if (!f.channel.endsWith("_simulator"))
          throw new Error("Outbound delivery must use a simulated channel");
        f.status = "delivered";
        f.delivered_at = now;
        f.content = String(args.p_content);
        const message: Message = {
          id: "followup-message-" + f.id,
          lead_id: f.lead_id,
          role: "assistant",
          content: f.content,
          channel: f.channel,
          sources: [],
          model: String(args.p_model),
          created_at: now,
        };
        data.messages.push(message as unknown as Record<string, unknown>);
        return {
          delivered: true,
          reason: "Delivered to synthetic recipient inbox",
        } as T;
      }
      throw new Error("Unknown database function: " + name);
    }, true);
  }
  async search(query: string) {
    if (this.client) {
      const { data, error } = await this.client.rpc("search_knowledge", {
        p_query: query,
        p_limit: 3,
      });
      if (error) throw new Error(error.message);
      return data;
    }
    const { localSearch } = await import("./knowledge");
    return localSearch(query);
  }
}
export const db = new Store();
export async function audit(
  type: string,
  detail: string,
  leadId: string | null = null,
  data: Record<string, unknown> = {},
  store = db,
) {
  const event: AuditEvent = {
    id: uid(),
    lead_id: leadId,
    type,
    detail,
    data,
    created_at: timestamp(),
  };
  await store.insert("events", event);
  console.info(
    JSON.stringify({
      event: type,
      lead_id: leadId,
      event_id: event.id,
      detail,
    }),
  );
  return event;
}
