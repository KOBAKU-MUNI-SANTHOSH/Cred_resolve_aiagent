export type Stage =
  | "New"
  | "Engaged"
  | "Qualified"
  | "Demo booked"
  | "Lost"
  | "Opted out"
  | "Escalated";
export type Channel = "web" | "email_simulator" | "whatsapp_simulator";
export interface Lead {
  id: string;
  name: string;
  email: string;
  company: string;
  segment: string;
  stage: Stage;
  score: number;
  consent: boolean;
  preferred_channel: Channel;
  timezone: string;
  facts: Record<string, string>;
  summary: string;
  objections: string[];
  recommended_product: string;
  next_step: string;
  lost_reason: string;
  synthetic: boolean;
  created_at: string;
  updated_at: string;
}
export interface Message {
  id: string;
  lead_id: string;
  role: "user" | "assistant";
  content: string;
  channel: Channel;
  sources: Source[];
  model: string;
  created_at: string;
}
export interface Source {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
}
export interface Knowledge {
  id: string;
  title: string;
  content: string;
  source_url: string;
  tags: string[];
  kind: "official" | "competitor" | "demo_policy";
  updated_at: string;
}
export interface Booking {
  id: string;
  lead_id: string;
  slot: string;
  confirmation: string;
  status: "confirmed" | "cancelled";
  created_at: string;
}
export interface Followup {
  id: string;
  lead_id: string;
  due_at: string;
  attempt: number;
  status: "pending" | "processing" | "delivered" | "suppressed" | "failed";
  channel: Channel;
  reason: string;
  content: string;
  idempotency_key: string;
  claimed_at: string | null;
  delivered_at: string | null;
  created_at: string;
}
export interface AuditEvent {
  id: string;
  lead_id: string | null;
  type: string;
  detail: string;
  data: Record<string, unknown>;
  created_at: string;
}
export interface LlmCall {
  id: string;
  lead_id: string | null;
  model: string;
  purpose: string;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  estimated_cost_usd: number;
  actual_cost_usd: number | null;
  success: boolean;
  error: string;
  created_at: string;
}
export interface Review {
  id: string;
  lead_id: string;
  reason: string;
  status: "open" | "correct" | "incorrect";
  note: string;
  created_at: string;
}
export interface Metrics {
  total_leads: number;
  qualified_leads: number;
  booked_demos: number;
  conversion_pct: number;
  opted_out: number;
  escalated: number;
  messages: number;
  followups_delivered: number;
  followups_suppressed: number;
  followup_bookings: number;
  followup_conversion_pct: number;
  model_calls: number;
  failure_pct: number;
  latency_p50_ms: number;
  latency_p95_ms: number;
  estimated_cost_usd: number;
  actual_cost_usd: number | null;
  total_tokens: number;
  cost_per_qualified_usd: number | null;
  cost_per_demo_usd: number | null;
  stages: Record<string, number>;
  products: Record<string, number>;
  objections: Record<string, number>;
  lost_reasons: Record<string, number>;
}
export interface Report {
  id: string;
  report_date: string;
  metrics: Metrics;
  narrative: string;
  recommendations: { text: string; metric: keyof Metrics; value: number }[];
  generation_mode: string;
  delivered_to: string;
  created_at: string;
}
export interface ToolActivity {
  name: string;
  input: Record<string, unknown>;
  result: unknown;
}
export type Table =
  | "leads"
  | "messages"
  | "bookings"
  | "followups"
  | "knowledge"
  | "events"
  | "llm_calls"
  | "reports"
  | "reviews";
export type Row =
  | Lead
  | Message
  | Booking
  | Followup
  | Knowledge
  | AuditEvent
  | LlmCall
  | Report
  | Review;
