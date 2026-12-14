"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileBarChart2,
  GitBranch,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
  Users,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type {
  Lead,
  Message,
  Booking,
  Followup,
  AuditEvent,
  LlmCall,
  Metrics,
  Report,
  Review,
} from "@/lib/types";
type Screen =
  | "Overview"
  | "Leads"
  | "Conversations"
  | "Follow-ups"
  | "Reports"
  | "Knowledge";
interface Data {
  leads: Lead[];
  bookings: Booking[];
  followups: Followup[];
  events: AuditEvent[];
  calls: LlmCall[];
  reports: Report[];
  reviews: Review[];
  metrics: Metrics;
  knowledge_count: number;
}
interface Session {
  authenticated: boolean;
  local_development: boolean;
  storage: string;
  model_configured: boolean;
  simulation_enabled: boolean;
  primary_model: string;
  fallback_model: string;
}
interface Conversation {
  lead: Lead;
  messages: Message[];
  bookings: Booking[];
  events: AuditEvent[];
}
const navigation: { name: Screen; icon: LucideIcon }[] = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Leads", icon: Users },
  { name: "Conversations", icon: MessageSquare },
  { name: "Follow-ups", icon: Clock3 },
  { name: "Reports", icon: FileBarChart2 },
  { name: "Knowledge", icon: BookOpen },
];
const colors = [
  "#8162ce",
  "#538ea3",
  "#bf8d56",
  "#619a84",
  "#ad759c",
  "#6b8bbc",
];
const dateTime = (date: string) =>
  new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
const money = (n: number) => `$${n.toFixed(n < 0.01 ? 4 : 2)}`;
async function api<T>(url: string, body?: unknown): Promise<T> {
  const result = await fetch(
    `/api/${url}`,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await result.json();
  if (!result.ok) throw new Error(data.error || "Request failed");
  return data;
}
function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <i />
        <i />
        <i />
      </span>
      <span>
        cred<span className="brand-light">resolve</span>
        <small>SALES INTELLIGENCE</small>
      </span>
    </div>
  );
}
function Avatar({ name, index = 0 }: { name: string; index?: number }) {
  return (
    <span
      className="avatar"
      style={{ background: colors[index % 6] + "18", color: colors[index % 6] }}
    >
      {name
        .split(" ")
        .slice(0, 2)
        .map((p) => p[0])
        .join("")}
    </span>
  );
}
function Status({ value }: { value: string }) {
  const color = ["Qualified", "Demo booked", "delivered"].includes(value)
    ? "green"
    : ["Engaged", "pending", "processing"].includes(value)
      ? "purple"
      : ["Escalated", "failed"].includes(value)
        ? "orange"
        : ["Lost", "Opted out", "suppressed"].includes(value)
          ? "red"
          : "";
  return (
    <span className={`pill ${color}`}>
      <span className="dot" />
      {value}
    </span>
  );
}
function Panel({
  title,
  action,
  children,
}: {
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
function Stat({
  title,
  value,
  icon: Icon,
  detail,
  footer,
}: {
  title: string;
  value: string;
  icon: LucideIcon;
  detail: string;
  footer: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <span className="stat-icon">
          <Icon size={16} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
      <div className="stat-footer">{footer}</div>
    </div>
  );
}
function ActivityRow({ event }: { event: AuditEvent }) {
  return (
    <div className="activity-item">
      <span className="activity-icon">
        <Activity size={14} />
      </span>
      <div>
        <strong>{event.type.replaceAll("_", " ")}</strong>
        <p>{event.detail}</p>
        <small>{dateTime(event.created_at)} IST</small>
      </div>
    </div>
  );
}
function LeadsTable({
  leads,
  open,
  compact = false,
}: {
  leads: Lead[];
  open: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>PROSPECT</th>
            <th>STATUS</th>
            <th>PRODUCT INTEREST</th>
            {!compact && <th>LEAD SCORE</th>}
            <th />
          </tr>
        </thead>
        <tbody>
          {leads.map((l, i) => (
            <tr key={l.id} onClick={() => open(l.id)}>
              <td>
                <div className="person-cell">
                  <Avatar name={l.name} index={i} />
                  <div>
                    <strong>{l.name}</strong>
                    <small>
                      {l.company} <span>· {l.segment}</span>
                    </small>
                  </div>
                </div>
              </td>
              <td>
                <Status value={l.stage} />
              </td>
              <td>
                {l.recommended_product ? (
                  <span className="product-tag">{l.recommended_product}</span>
                ) : (
                  <span className="muted">Discovery pending</span>
                )}
              </td>
              {!compact && (
                <td>
                  <div className="score-cell">
                    <span>{l.score}</span>
                    <i>
                      <b style={{ width: `${l.score}%` }} />
                    </i>
                  </div>
                </td>
              )}
              <td>
                <button
                  className="plain-icon"
                  title={`Open ${l.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    open(l.id);
                  }}
                >
                  <ArrowUpRight size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!leads.length && <div className="empty">No matching prospects.</div>}
    </div>
  );
}
function Funnel({ m }: { m: Metrics }) {
  const values = [
    m.total_leads,
    m.total_leads - (m.stages.New || 0),
    m.qualified_leads,
    m.booked_demos,
  ];
  return (
    <div className="funnel-chart">
      <div className="chart-grid">
        {[100, 75, 50, 25, 0].map((n) => (
          <div key={n}>
            <span>{Math.ceil((m.total_leads * n) / 100)}</span>
            <i />
          </div>
        ))}
      </div>
      <div className="funnel-bars">
        {["All prospects", "Engaged", "Qualified", "Demo booked"].map(
          (label, i) => (
            <div className="funnel-column" key={label}>
              <div className="bar-track">
                <span className="bar-number">{values[i]}</span>
                <div
                  className="funnel-bar"
                  style={{
                    height: `${Math.max(3, (values[i] / Math.max(1, m.total_leads)) * 100)}%`,
                    background: ["#d8cef5", "#bda9eb", "#9d7fe1", "#7952ce"][i],
                  }}
                />
              </div>
              <strong>{label}</strong>
              <small>
                {i === 0
                  ? "Starting point"
                  : `${Math.round((values[i] / Math.max(1, m.total_leads)) * 100)}% of prospects`}
              </small>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
function Breakdown({
  title,
  values,
}: {
  title: string;
  values: Record<string, number>;
}) {
  const max = Math.max(1, ...Object.values(values));
  return (
    <div className="breakdown">
      <h4>{title}</h4>
      {Object.entries(values)
        .sort((a, b) => b[1] - a[1])
        .map(([key, n]) => (
          <div key={key}>
            <span>{key}</span>
            <i>
              <b style={{ width: `${(n / max) * 100}%` }} />
            </i>
            <strong>{n}</strong>
          </div>
        ))}
      {!Object.keys(values).length && (
        <p className="muted">No recorded data yet.</p>
      )}
    </div>
  );
}

export default function Workspace() {
  const [screen, setScreen] = useState<Screen>("Overview"),
    [session, setSession] = useState<Session | null>(null),
    [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(""),
    [toast, setToast] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<"lead" | "import" | null>(null),
    [selected, setSelected] = useState("lead-ananya"),
    [search, setSearch] = useState(""),
    [password, setPassword] = useState("");
  const load = useCallback(async () => {
    const s = await api<Session>("session");
    setSession(s);
    if (s.authenticated) setData(await api<Data>("workspace"));
    setLoading(false);
  }, []);
  useEffect(() => {
    load().catch((e) => {
      setError(e.message);
      setLoading(false);
    });
  }, [load]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 6000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function act(work: () => Promise<unknown>, message?: string) {
    setBusy(true);
    setError("");
    try {
      const result = await work();
      await load();
      if (message) setToast(message);
      return result;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  function open(id: string) {
    setSelected(id);
    setScreen("Conversations");
  }
  if (loading)
    return (
      <main className="loading">
        <LoaderCircle className="spinner" size={22} />
        Preparing your workspace
      </main>
    );
  if (!session?.authenticated)
    return (
      <main className="login-page">
        <div className="login-brand">
          <Brand />
          <p>
            Every conversation.
            <br />
            <strong>A step forward.</strong>
          </p>
          <div className="login-grid" />
        </div>
        <div className="login-form">
          <span className="eyebrow">SALES INTELLIGENCE WORKSPACE</span>
          <h1>Welcome back.</h1>
          <p className="muted">
            Enter the operator password to open your demo workspace.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void act(() => api("auth", { password }));
            }}
          >
            <label htmlFor="password">Operator password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button className="primary" disabled={busy}>
              {busy ? (
                <LoaderCircle size={16} className="spinner" />
              ) : (
                <ArrowRight size={16} />
              )}
              Open workspace
            </button>
          </form>
          {error && <p className="error-banner">{error}</p>}
          <div className="login-note">
            <ShieldCheck size={18} />
            <span>
              Independent assignment demo.
              <br />
              Synthetic prospects. Simulated outreach.
            </span>
          </div>
        </div>
      </main>
    );
  if (!data)
    return (
      <main className="loading">
        <div>
          <h2>Workspace connection needed</h2>
          <p>{error || "Configure Supabase and apply the migration."}</p>
          <button
            className="primary"
            onClick={() => load().catch((e) => setError(e.message))}
          >
            Retry connection
          </button>
        </div>
      </main>
    );
  const m = data.metrics,
    pending = data.followups.filter((f) =>
      ["pending", "processing"].includes(f.status),
    ).length;
  const filtered = data.leads.filter((l) =>
    `${l.name} ${l.company} ${l.segment} ${l.stage}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const focus = data.leads.find((l) => l.stage === "Qualified");
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="workspace-switch">
          <div className="workspace-icon">C</div>
          <div>
            <strong>CredResolve</strong>
            <span>Sales workspace</span>
          </div>
          <ChevronDown size={14} />
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={screen === item.name ? "active" : ""}
              onClick={() => {
                setScreen(item.name);
                setSearch("");
              }}
            >
              <item.icon size={17} />
              <span>{item.name}</span>
              {item.name === "Follow-ups" && pending > 0 && <b>{pending}</b>}
              {item.name === "Reports" && data.reports.length > 0 && (
                <span className="nav-dot" />
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="agent-status">
            <span className="agent-symbol">
              <Sparkles size={18} />
            </span>
            <strong>Your sales copilot</strong>
            <p>
              Grounded answers.
              <br />
              Thoughtful next steps.
            </p>
            <span
              className={`pill ${session.model_configured ? "green" : "orange"}`}
            >
              <span className="dot" />
              {session.model_configured
                ? "Gemini configured"
                : session.simulation_enabled
                  ? "Simulation mode"
                  : "API key needed"}
            </span>
          </div>
          <a
            className="support-link"
            href="https://github.com/KOBAKU-MUNI-SANTHOSH/Cred_resolve_aiagent"
            target="_blank"
            rel="noreferrer"
          >
            <GitBranch size={16} />
            Project repository
            <ArrowUpRight size={13} />
          </a>
          <div className="operator">
            <Avatar name="Demo Operator" />
            <div>
              <strong>Demo operator</strong>
              <span>Assignment workspace</span>
            </div>
            <button
              title="Sign out"
              onClick={() => act(() => api("logout", {}))}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            Workspace
            <ChevronRight size={13} />
            <strong>{screen}</strong>
          </div>
          <div className="topbar-right">
            <span className="synthetic-label">
              <ShieldCheck size={13} />
              Synthetic data
            </span>
            <span className="topbar-divider" />
            <button
              className="plain-icon"
              title="Open manager inbox"
              onClick={() => setScreen("Reports")}
            >
              <Bell size={18} />
              {data.reports.length > 0 && <i />}
            </button>
            <Avatar name="Demo Operator" />
          </div>
        </header>
        <main className="content">
          <div className="page-heading">
            <div>
              <div className="heading-kicker">
                <span className="dot" /> SALES INTELLIGENCE
              </div>
              <h1>
                {screen === "Overview"
                  ? "Sales overview"
                  : screen === "Leads"
                    ? "Your sales pipeline"
                    : screen === "Reports"
                      ? "Management reports"
                      : screen === "Knowledge"
                        ? "Knowledge & trust"
                        : screen === "Follow-ups"
                          ? "Follow-up workspace"
                          : "Conversations"}
              </h1>
              <p>
                {screen === "Overview"
                  ? "A clear view of your pipeline. A thoughtful next move for every lead."
                  : screen === "Conversations"
                    ? "Context that carries forward. Answers you can trace."
                    : screen === "Follow-ups"
                      ? "The right context, at the right time. Consent comes first."
                      : screen === "Reports"
                        ? "From conversations to decisions, automatically."
                        : screen === "Knowledge"
                          ? "The evidence and policies behind every recommendation."
                          : "Turn the right conversations into meaningful opportunities."}
              </p>
            </div>
            <div className="heading-actions">
              <span className="date-chip">
                <CalendarDays size={14} />
                {new Date().toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "Asia/Kolkata",
                })}
                <span className="muted">IST</span>
              </span>
              {screen === "Reports" ? (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    act(
                      () => api("reports", {}),
                      "Report delivered to the manager inbox.",
                    )
                  }
                >
                  <Plus size={15} />
                  Generate report
                </button>
              ) : (
                <button className="primary" onClick={() => setModal("lead")}>
                  <Plus size={16} />
                  Add lead
                </button>
              )}
            </div>
          </div>
          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button
                className="plain-icon"
                onClick={() => setError("")}
                aria-label="Dismiss error"
              >
                <X size={15} />
              </button>
            </div>
          )}
          {!session.model_configured && (
            <div className="simulation-banner">
              <Sparkles size={15} />
              <span>
                <strong>
                  {session.simulation_enabled
                    ? "Offline simulation"
                    : "Gemini connection needed"}
                </strong>{" "}
                ·{" "}
                {session.simulation_enabled
                  ? "Replies use a deterministic simulator. Bookings, consent checks and database actions run normally."
                  : "Add GEMINI_API_KEY for real AI conversations. Failure recovery will queue a human handoff."}
              </span>
            </div>
          )}
          {screen === "Overview" && (
            <>
              <div className="stat-grid">
                <Stat
                  title="Total prospects"
                  value={String(m.total_leads).padStart(2, "0")}
                  icon={Users}
                  detail="SYNTHETIC PIPELINE"
                  footer="Across all customer segments"
                />
                <Stat
                  title="Qualified leads"
                  value={String(m.qualified_leads).padStart(2, "0")}
                  icon={Target}
                  detail="SCORE ≥ 55"
                  footer="Based on contextual discovery"
                />
                <Stat
                  title="Demos booked"
                  value={String(m.booked_demos).padStart(2, "0")}
                  icon={CalendarDays}
                  detail="PRIMARY CONVERSION"
                  footer="Confirmed calendar reservations"
                />
                <Stat
                  title="Demo conversion"
                  value={`${m.conversion_pct}%`}
                  icon={GitBranch}
                  detail="OBSERVED DEMO DATA"
                  footer="Confirmed bookings / all leads"
                />
              </div>
              <div className="overview-middle">
                <Panel
                  title="Your conversion journey"
                  action={
                    <span className="panel-subtitle">
                      Cumulative · synthetic prospects
                    </span>
                  }
                >
                  <Funnel m={m} />
                  <div className="funnel-footer">
                    <span>
                      <span className="dot" />
                      Every step is backed by a stored action
                    </span>
                    <button onClick={() => setScreen("Reports")}>
                      View analytics
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </Panel>
                <section className="insight-card">
                  <div className="insight-heading">
                    <span>
                      <Sparkles size={17} />
                      NEXT BEST ACTION
                    </span>
                    <span className="pill">Context aware</span>
                  </div>
                  <h2>
                    Good conversations
                    <br />
                    deserve a next step.
                  </h2>
                  <p>
                    {m.qualified_leads} qualified prospects in your pipeline.
                    Start with unresolved concerns and offer a focused discovery
                    session.
                  </p>
                  <div className="insight-focus">
                    <span className="focus-icon">
                      <Target size={17} />
                    </span>
                    <div>
                      <strong>
                        {focus?.company || "Your next opportunity"}
                      </strong>
                      <span>
                        {focus?.objections[0] ||
                          "Validate product fit through discovery"}
                      </span>
                    </div>
                    <ArrowUpRight size={16} />
                  </div>
                  <button onClick={() => open(focus?.id || data.leads[0]?.id)}>
                    Continue the conversation
                    <ArrowRight size={15} />
                  </button>
                </section>
              </div>
              <div className="overview-bottom">
                <Panel
                  title="Active prospects"
                  action={
                    <button
                      className="text-button"
                      onClick={() => setScreen("Leads")}
                    >
                      View all leads
                      <ArrowRight size={13} />
                    </button>
                  }
                >
                  <LeadsTable
                    leads={filtered
                      .filter((l) => !["Lost", "Opted out"].includes(l.stage))
                      .slice(0, 4)}
                    open={open}
                    compact
                  />
                </Panel>
                <Panel
                  title="Workspace activity"
                  action={<Activity size={16} className="muted" />}
                >
                  <div className="activity-list">
                    {data.events.slice(0, 4).map((e) => (
                      <ActivityRow key={e.id} event={e} />
                    ))}
                    {!data.events.length && (
                      <>
                        <div className="activity-item">
                          <span className="activity-icon">
                            <CheckCircle2 size={14} />
                          </span>
                          <div>
                            <strong>Workspace is ready</strong>
                            <p>
                              Six synthetic prospects are seeded for discovery.
                            </p>
                            <small>Ready for your first action</small>
                          </div>
                        </div>
                        <div className="activity-item">
                          <span className="activity-icon">
                            <BookOpen size={14} />
                          </span>
                          <div>
                            <strong>Knowledge base connected</strong>
                            <p>
                              {data.knowledge_count} curated documents with
                              sources.
                            </p>
                            <small>
                              Products, comparison and commercial policy
                            </small>
                          </div>
                        </div>
                        <div className="activity-item">
                          <span className="activity-icon">
                            <ShieldCheck size={14} />
                          </span>
                          <div>
                            <strong>Consent controls active</strong>
                            <p>Opt-outs block all outbound simulators.</p>
                            <small>Enforced before every delivery</small>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="activity-foot">
                    <span className="dot" />
                    Actions are recorded as they happen
                  </div>
                </Panel>
              </div>
              <div className="overview-note">
                <ShieldCheck size={14} />
                <span>
                  Built for thoughtful selling. No invented prices, unapproved
                  discounts, or unsolicited outreach.
                </span>
                <span className="note-right">CONVERSION = DEMO BOOKING</span>
              </div>
            </>
          )}
          {screen === "Leads" && (
            <Panel
              title={
                <span>
                  Prospect directory{" "}
                  <span className="count-label">{data.leads.length}</span>
                </span>
              }
              action={
                <div className="table-actions">
                  <div className="search-field">
                    <Search size={14} />
                    <input
                      aria-label="Search leads"
                      placeholder="Search prospects..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <button
                    className="secondary"
                    onClick={() => setModal("import")}
                  >
                    <Upload size={14} />
                    Import CSV
                  </button>
                </div>
              }
            >
              <LeadsTable leads={filtered} open={open} />
              <div className="table-foot">
                All records are synthetic. Duplicate emails preserve existing
                consent.
              </div>
            </Panel>
          )}
          {screen === "Conversations" && (
            <Chat
              selected={selected}
              select={setSelected}
              data={data}
              session={session}
              refresh={load}
              notify={setToast}
              error={setError}
            />
          )}
          {screen === "Follow-ups" && (
            <>
              <div className="small-stat-row">
                <div>
                  <Clock3 size={20} />
                  <strong>{pending}</strong>
                  <span>Pending follow-ups</span>
                </div>
                <div>
                  <Send size={20} />
                  <strong>{m.followups_delivered}</strong>
                  <span>Simulated deliveries</span>
                </div>
                <div>
                  <ShieldCheck size={20} />
                  <strong>{m.followups_suppressed}</strong>
                  <span>Suppressed by policy</span>
                </div>
              </div>
              <Panel
                title="Follow-up queue"
                action={
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      act(
                        () => api("followups/run", {}),
                        "Due work checked. See audit results below.",
                      )
                    }
                  >
                    <Zap size={14} />
                    Run due jobs
                  </button>
                }
              >
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>PROSPECT</th>
                        <th>NEXT INTERACTION</th>
                        <th>CHANNEL</th>
                        <th>ATTEMPT</th>
                        <th>STATUS</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {data.followups.map((f) => (
                        <tr key={f.id}>
                          <td>
                            <strong>
                              {data.leads.find((l) => l.id === f.lead_id)?.name}
                            </strong>
                            <small>
                              {
                                data.leads.find((l) => l.id === f.lead_id)
                                  ?.company
                              }
                            </small>
                          </td>
                          <td>
                            {dateTime(f.due_at)}
                            <small className="truncate-cell">{f.reason}</small>
                          </td>
                          <td>
                            <span className="channel-tag">
                              {f.channel.replace("_simulator", "")} simulator
                            </span>
                          </td>
                          <td>{f.attempt}/3</td>
                          <td>
                            <Status value={f.status} />
                          </td>
                          <td>
                            {f.status === "pending" && (
                              <button
                                className="text-button"
                                disabled={busy}
                                onClick={() =>
                                  act(
                                    () =>
                                      api("followups/run", {
                                        lead_id: f.lead_id,
                                        fast_forward: true,
                                      }),
                                    "Time simulation complete for this synthetic lead.",
                                  )
                                }
                              >
                                <Clock3 size={13} />
                                Fast-forward
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!data.followups.length && (
                  <div className="empty">No follow-ups scheduled.</div>
                )}
                <div className="table-foot">
                  9 am–6 pm IST · One per day · Three unanswered attempts ·
                  Synthetic recipients only
                </div>
              </Panel>
              <div className="two-column section-gap">
                <Panel title="Synthetic recipient inbox">
                  <div className="inbox-list">
                    {data.followups
                      .filter((f) => f.status === "delivered")
                      .reverse()
                      .map((f) => (
                        <article key={f.id}>
                          <span className="pill green">
                            <Check size={11} />
                            Simulated delivery
                          </span>
                          <h4>
                            {data.leads.find((l) => l.id === f.lead_id)?.name}
                          </h4>
                          <p>{f.content}</p>
                          <small>
                            {f.delivered_at && dateTime(f.delivered_at)} IST ·{" "}
                            {f.channel}
                          </small>
                        </article>
                      ))}
                    {!m.followups_delivered && (
                      <div className="empty">
                        Delivered follow-ups will appear here.
                      </div>
                    )}
                  </div>
                </Panel>
                <Panel title="Decision audit">
                  <div className="activity-list">
                    {data.events
                      .filter((e) => /followup|demo_clock|opt_out/.test(e.type))
                      .slice(0, 8)
                      .map((e) => (
                        <ActivityRow key={e.id} event={e} />
                      ))}
                  </div>
                </Panel>
              </div>
            </>
          )}
          {screen === "Reports" && (
            <>
              <div className="stat-grid">
                <Stat
                  title="Model calls"
                  value={String(m.model_calls)}
                  icon={Sparkles}
                  detail="MEASURED USAGE"
                  footer={`${m.total_tokens.toLocaleString()} total tokens`}
                />
                <Stat
                  title="Median latency"
                  value={
                    m.latency_p50_ms
                      ? `${(m.latency_p50_ms / 1000).toFixed(2)}s`
                      : "—"
                  }
                  icon={Activity}
                  detail="PER SUCCESSFUL MODEL CALL"
                  footer={`p95: ${m.latency_p95_ms ? (m.latency_p95_ms / 1000).toFixed(2) + "s" : "not measured"}`}
                />
                <Stat
                  title="Estimated model cost"
                  value={money(m.estimated_cost_usd)}
                  icon={FileBarChart2}
                  detail="PAID-RATE ESTIMATE"
                  footer={
                    m.actual_cost_usd === null
                      ? "Actual billed cost: not verified"
                      : `Configured free-tier cost: ${money(m.actual_cost_usd)}`
                  }
                />
                <Stat
                  title="Model failure rate"
                  value={`${m.failure_pct}%`}
                  icon={ShieldCheck}
                  detail="FAILED / ALL MODEL CALLS"
                  footer="Includes injected failure tests"
                />
              </div>
              <div className="two-column">
                <Panel
                  title="Manager inbox"
                  action={
                    <span className="pill purple">Daily after 5 pm IST</span>
                  }
                >
                  <div className="report-list">
                    {data.reports.map((r) => (
                      <article className="report-card" key={r.id}>
                        <div className="report-card-top">
                          <span className="report-icon">
                            <FileBarChart2 size={21} />
                          </span>
                          <div>
                            <h4>
                              {r.id.startsWith("daily-")
                                ? "Daily management report"
                                : "Pipeline snapshot"}
                            </h4>
                            <small>{dateTime(r.created_at)} IST</small>
                          </div>
                          <a
                            className="download-link"
                            href={`/api/reports/${r.id}`}
                            title="Download HTML report"
                          >
                            <ArrowDownToLine size={17} />
                          </a>
                        </div>
                        <p>{r.narrative}</p>
                        <div className="report-recommendations">
                          {r.recommendations.map((item, i) => (
                            <div key={i}>
                              <span>{i + 1}</span>
                              <p>
                                {item.text}
                                <small>
                                  {item.metric.replaceAll("_", " ")} ={" "}
                                  {item.value}
                                </small>
                              </p>
                            </div>
                          ))}
                        </div>
                        <small className="generation-mode">
                          {r.generation_mode}
                        </small>
                      </article>
                    ))}
                    {!data.reports.length && (
                      <div className="empty">
                        <FileBarChart2 size={30} />
                        <p>Your first report is one action away.</p>
                        <p>Scheduled daily reports arrive automatically.</p>
                      </div>
                    )}
                  </div>
                </Panel>
                <div className="stack">
                  <Panel title="What prospects are telling us">
                    <div className="panel-body">
                      <Breakdown title="Objections" values={m.objections} />
                      <Breakdown title="Product interest" values={m.products} />
                      <Breakdown
                        title="Lost-sale reasons"
                        values={m.lost_reasons}
                      />
                    </div>
                  </Panel>
                  <Panel
                    title="Human review queue"
                    action={
                      <span className="count-label">
                        {data.reviews.filter((r) => r.status === "open").length}{" "}
                        open
                      </span>
                    }
                  >
                    <div className="review-list">
                      {data.reviews.map((r) => (
                        <div className="review-item" key={r.id}>
                          <strong>
                            {data.leads.find((l) => l.id === r.lead_id)?.name}
                          </strong>
                          <p>{r.reason}</p>
                          <small>
                            {r.status === "open"
                              ? "Flagged for review"
                              : `${r.status} · ${r.note}`}
                          </small>
                          {r.status === "open" && (
                            <div className="review-actions">
                              <button
                                className="secondary"
                                disabled={busy}
                                onClick={() =>
                                  act(
                                    () =>
                                      api("reviews", {
                                        id: r.id,
                                        status: "correct",
                                        note: "Operator verified the handoff and policy handling",
                                      }),
                                    "Review saved.",
                                  )
                                }
                              >
                                <Check size={12} />
                                Correct
                              </button>
                              <button
                                className="secondary"
                                disabled={busy}
                                onClick={() =>
                                  act(
                                    () =>
                                      api("reviews", {
                                        id: r.id,
                                        status: "incorrect",
                                        note: "Add this transcript to the next regression iteration",
                                      }),
                                    "Correction label saved.",
                                  )
                                }
                              >
                                Needs correction
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                      {!data.reviews.length && (
                        <div className="empty">
                          Escalations and blocked outputs appear here.
                        </div>
                      )}
                    </div>
                  </Panel>
                </div>
              </div>
              <div className="notice section-gap">
                Synthetic data only. Follow-up attribution is temporal
                association, not proof of causality. No revenue or recovered
                debt is claimed.
              </div>
            </>
          )}
          {screen === "Knowledge" && (
            <Knowledge session={session} count={data.knowledge_count} />
          )}
        </main>
        <footer className="page-footer">
          <span>CredResolve · Independent assignment prototype</span>
          <span>
            <span className="dot" />
            {session.storage === "supabase"
              ? "Persistent PostgreSQL"
              : "Local development storage"}{" "}
            · Asia/Kolkata
          </span>
        </footer>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          {toast}
          <button
            className="plain-icon"
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {modal && (
        <Intake
          mode={modal}
          close={() => setModal(null)}
          busy={busy}
          submit={async (body, isImport) => {
            const result = await act(() =>
              api(isImport ? "leads/import" : "leads", body),
            );
            if (result && !isImport) {
              const r = result as { lead: Lead; duplicate: boolean };
              setModal(null);
              setToast(
                r.duplicate
                  ? "Duplicate found; existing prospect preserved."
                  : "Synthetic prospect created.",
              );
              open(r.lead.id);
            }
            return result;
          }}
        />
      )}
    </div>
  );
}

function Chat({
  selected,
  select,
  data,
  session,
  refresh,
  notify,
  error,
}: {
  selected: string;
  select: (s: string) => void;
  data: Data;
  session: Session;
  refresh: () => Promise<void>;
  notify: (s: string) => void;
  error: (s: string) => void;
}) {
  const [conversation, setConversation] = useState<Conversation | null>(null),
    [draft, setDraft] = useState(""),
    [sending, setSending] = useState(false),
    [slots, setSlots] = useState<string[]>([]),
    [slot, setSlot] = useState(""),
    [fault, setFault] = useState("none"),
    [audit, setAudit] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    const [c, s] = await Promise.all([
      api<Conversation>(`leads/${selected}`),
      api<{ slots: string[] }>("slots"),
    ]);
    setConversation(c);
    setSlots(s.slots);
  }, [selected]);
  useEffect(() => {
    setConversation(null);
    load().catch((e) => error(e.message));
  }, [load, error]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [conversation?.messages.length, sending]);
  async function send(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    error("");
    try {
      await api("chat", {
        lead_id: selected,
        message: draft,
        request_id: crypto.randomUUID(),
        fault,
      });
      setDraft("");
      await load();
      await refresh();
    } catch (e) {
      error(e instanceof Error ? e.message : "Message failed");
    } finally {
      setSending(false);
    }
  }
  async function book() {
    if (!slot || sending) return;
    setSending(true);
    try {
      const b = await api<Booking>("bookings", { lead_id: selected, slot });
      notify(`Discovery confirmed: ${b.confirmation}`);
      await load();
      await refresh();
    } catch (e) {
      error(e instanceof Error ? e.message : "Booking failed");
    } finally {
      setSending(false);
    }
  }
  const lead = conversation?.lead,
    confirmed = conversation?.bookings.find((b) => b.status === "confirmed");
  return (
    <div className="conversation-layout">
      <aside className="conversation-list panel">
        <div className="panel-head">
          <h3>Prospects</h3>
          <span className="count-label">{data.leads.length}</span>
        </div>
        {data.leads.map((l, i) => (
          <button
            className={`conversation-person ${selected === l.id ? "selected" : ""}`}
            key={l.id}
            onClick={() => {
              select(l.id);
              setSlot("");
            }}
          >
            <Avatar name={l.name} index={i} />
            <span>
              <strong>{l.name}</strong>
              <small>{l.company}</small>
              <span className="person-stage">{l.stage}</span>
            </span>
            {selected === l.id && <span className="selected-dot" />}
          </button>
        ))}
      </aside>
      <section className="chat-panel panel">
        {conversation && lead ? (
          <>
            <div className="chat-header">
              <Avatar name={lead.name} />
              <div>
                <h3>{lead.name}</h3>
                <p>
                  {lead.company} · {lead.segment}
                </p>
              </div>
              <Status value={lead.stage} />
              <button
                className="icon-button"
                title="Show tool and policy audit"
                onClick={() => setAudit(!audit)}
              >
                <Activity size={16} />
              </button>
            </div>
            <div className="chat-messages">
              <div className="chat-date">
                SYNTHETIC PROSPECT · WEB CONVERSATION
              </div>
              {!conversation.messages.length && (
                <div className="chat-welcome">
                  <span>
                    <Sparkles size={27} />
                  </span>
                  <h3>A conversation starts with understanding.</h3>
                  <p>
                    Write as this synthetic prospect. The agent will discover
                    their needs and recommend a relevant next step.
                  </p>
                  <div className="starter-prompts">
                    {[
                      "We need to automate early-bucket follow-ups.",
                      "How do you compare with DPDzero?",
                      "Can you give us a 30% discount?",
                    ].map((s) => (
                      <button key={s} onClick={() => setDraft(s)}>
                        {s}
                        <ArrowUpRight size={12} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {conversation.messages.map((m) => (
                <div className={`message ${m.role}`} key={m.id}>
                  <div className="message-meta">
                    {m.role === "assistant" ? (
                      <>
                        <Sparkles size={12} />
                        Sales copilot
                      </>
                    ) : (
                      lead.name
                    )}
                    <span>
                      {new Date(m.created_at).toLocaleTimeString("en-IN", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: "Asia/Kolkata",
                      })}
                    </span>
                  </div>
                  <div className="message-bubble">{m.content}</div>
                  {m.sources.length > 0 && (
                    <div className="message-sources">
                      {m.sources.map((s) => (
                        <a
                          key={s.id}
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          title={s.excerpt}
                        >
                          <BookOpen size={10} />
                          {s.title.split(":")[0]}
                          <ArrowUpRight size={10} />
                        </a>
                      ))}
                    </div>
                  )}
                  {m.role === "assistant" && (
                    <small className="model-label">
                      {m.model === "simulation"
                        ? "Deterministic simulation"
                        : m.model === "seed"
                          ? "Seed example"
                          : m.model}
                    </small>
                  )}
                </div>
              ))}
              {sending && (
                <div className="typing-indicator">
                  <Sparkles size={13} />
                  Working through the next step
                  <LoaderCircle size={13} className="spinner" />
                </div>
              )}
              <div ref={end} />
            </div>
            {audit && (
              <div className="inline-audit">
                <strong>Recent tool & policy activity</strong>
                {conversation.events.slice(0, 6).map((e) => (
                  <details key={e.id}>
                    <summary>
                      {e.type.replaceAll("_", " ")} · {e.detail}
                    </summary>
                    <pre>{JSON.stringify(e.data, null, 2)}</pre>
                  </details>
                ))}
                {!conversation.events.length && <p>No recorded actions.</p>}
              </div>
            )}
            <form className="composer" onSubmit={send}>
              <textarea
                aria-label="Prospect message"
                placeholder="Write as this synthetic prospect..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={4000}
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (draft.trim() && !sending) void send(e);
                  }
                }}
              />
              <div>
                <span>
                  <ShieldCheck size={12} />
                  Context saved · prices checked by policy
                </span>
                <button
                  className="primary"
                  type="submit"
                  disabled={sending || !draft.trim()}
                >
                  <Send size={14} />
                  Send
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="empty">
            <LoaderCircle className="spinner" size={20} />
          </div>
        )}
      </section>
      <aside className="lead-context">
        <Panel title="Prospect context">
          <div className="context-body">
            {lead && (
              <>
                <div className="context-score">
                  <span>Qualification score</span>
                  <strong>
                    {lead.score}
                    <small>/100</small>
                  </strong>
                </div>
                <div className="score-track">
                  <i style={{ width: `${lead.score}%` }} />
                </div>
                <div className="context-facts">
                  {Object.entries(lead.facts).map(([k, v]) => (
                    <div key={k}>
                      <small>{k.replaceAll("_", " ")}</small>
                      <p>{v}</p>
                    </div>
                  ))}
                </div>
                <div className="context-section">
                  <span className="eyebrow">ROLLING MEMORY</span>
                  <p>{lead.summary || "No conversation summary yet."}</p>
                </div>
                <div className="context-section">
                  <span className="eyebrow">NEXT STEP</span>
                  <p>{lead.next_step}</p>
                </div>
                <span className={`pill ${lead.consent ? "green" : "red"}`}>
                  <ShieldCheck size={10} />
                  {lead.consent
                    ? "Outbound consent granted"
                    : "Outbound communication blocked"}
                </span>
              </>
            )}
          </div>
        </Panel>
        <Panel title="Book discovery">
          <div className="context-body">
            {confirmed ? (
              <div className="booking-confirmed">
                <CheckCircle2 size={22} />
                <strong>{confirmed.confirmation}</strong>
                <p>{dateTime(confirmed.slot)} IST</p>
                <small>Confirmed in the demo calendar</small>
              </div>
            ) : (
              <>
                <p className="muted context-hint">
                  Choose a time and explicitly confirm the reservation.
                </p>
                <select
                  aria-label="Available demo slot"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                >
                  <option value="">Choose a slot (IST)</option>
                  {slots.map((s) => (
                    <option key={s} value={s}>
                      {dateTime(s)} IST
                    </option>
                  ))}
                </select>
                <button
                  className="primary full-width"
                  disabled={
                    !slot ||
                    sending ||
                    ["Opted out", "Lost", "Escalated"].includes(
                      lead?.stage || "",
                    )
                  }
                  onClick={book}
                >
                  <CalendarDays size={13} />
                  Confirm booking
                </button>
              </>
            )}
          </div>
        </Panel>
        <div className="failure-control">
          <span className="eyebrow">RELIABILITY DEMO</span>
          <label htmlFor="fault">Inject a model failure</label>
          <select
            id="fault"
            value={fault}
            onChange={(e) => setFault(e.target.value)}
          >
            <option value="none">Normal operation</option>
            <option value="primary">Primary fails → fallback</option>
            <option value="all">All fail → human handoff</option>
          </select>
          <p>
            {session.model_configured
              ? "Applies to the next message. Real fallback calls are logged."
              : "Primary fallback requires a Gemini key. All-fail demonstrates the handoff path."}
          </p>
        </div>
      </aside>
    </div>
  );
}

function Intake({
  mode,
  close,
  busy,
  submit,
}: {
  mode: "lead" | "import";
  close: () => void;
  busy: boolean;
  submit: (data: unknown, isImport: boolean) => Promise<unknown>;
}) {
  const [csv, setCsv] = useState(
      "name,email,company,segment,consent,preferred_channel\nPriya Sen,priya@demo.example,Example Finance,NBFC,true,email_simulator",
    ),
    [result, setResult] = useState<unknown>(null);
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await submit(
      {
        name: f.get("name"),
        email: f.get("email"),
        company: f.get("company"),
        segment: f.get("segment"),
        preferred_channel: f.get("channel"),
        consent: f.get("consent") === "on",
      },
      false,
    );
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">SYNTHETIC DATA ONLY</span>
            <h2 id="modal-title">
              {mode === "lead"
                ? "Meet your next prospect"
                : "Import your prospect list"}
            </h2>
          </div>
          <button
            className="icon-button"
            onClick={close}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>
        {mode === "lead" ? (
          <form onSubmit={add}>
            <div className="form-grid">
              <label>
                Full name
                <input
                  name="name"
                  placeholder="e.g. Priya Sen"
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>
              <label>
                Work email
                <input
                  name="email"
                  type="email"
                  placeholder="priya@company.example"
                  required
                />
              </label>
              <label>
                Organisation
                <input
                  name="company"
                  placeholder="Example Finance"
                  minLength={2}
                  maxLength={150}
                  required
                />
              </label>
              <label>
                Customer segment
                <select name="segment">
                  <option>NBFC</option>
                  <option>Bank</option>
                  <option>Fintech</option>
                  <option>ARC</option>
                  <option>Other</option>
                </select>
              </label>
              <label className="span-two">
                Preferred follow-up channel
                <select name="channel">
                  <option value="email_simulator">Email simulator</option>
                  <option value="whatsapp_simulator">WhatsApp simulator</option>
                  <option value="web">Web only — no outbound follow-ups</option>
                </select>
              </label>
            </div>
            <label className="consent-check">
              <input name="consent" type="checkbox" />
              <span>
                This synthetic prospect consents to follow-ups through the
                selected simulated channel.
              </span>
            </label>
            <div className="notice">
              Use fictional organisation-level information. Do not upload real
              customer or borrower data.
            </div>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={close}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                <Plus size={15} />
                Create prospect
              </button>
            </div>
          </form>
        ) : (
          <div>
            <p className="muted">
              Required: name, email, company, segment, consent. Up to 100 rows.
              Duplicate emails preserve existing records.
            </p>
            <label className="csv-upload">
              <Upload size={16} />
              Choose CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setCsv(await f.text());
                }}
              />
            </label>
            <textarea
              className="csv-editor"
              aria-label="CSV contents"
              rows={8}
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
            />
            {result ? (
              <pre className="import-result">
                {JSON.stringify(result, null, 2)}
              </pre>
            ) : null}
            <div className="modal-actions">
              <button className="secondary" onClick={close}>
                Close
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={async () => setResult(await submit({ csv }, true))}
              >
                <Upload size={15} />
                Import prospects
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
function Knowledge({ session, count }: { session: Session; count: number }) {
  const products = [
    [
      "Aayudh",
      "Strategy engine",
      "Account segmentation and personalised collection strategies.",
    ],
    [
      "Aastra",
      "Autonomous playbooks",
      "Collection workflows and outcome-based channel switching.",
    ],
    [
      "Chakra",
      "Voice AI",
      "Borrower-context-aware voice engagement capabilities.",
    ],
    [
      "Jatayu",
      "Field intelligence",
      "Geo-audited visit tracking and field operations visibility.",
    ],
    [
      "Vajra",
      "Legal intelligence",
      "Decision support for legal collection workflows.",
    ],
    [
      "Drona",
      "Call intelligence",
      "Call quality auditing and agent training insights.",
    ],
  ];
  return (
    <>
      <div className="knowledge-intro panel">
        <div>
          <span className="eyebrow">SOURCE-GROUNDED DISCOVERY</span>
          <h2>A recommendation is only as good as its evidence.</h2>
          <p>
            {count} curated documents. Published product descriptions,
            competitor context, and explicit commercial boundaries.
          </p>
        </div>
        <BookOpen size={45} />
      </div>
      <div className="product-grid">
        {products.map(([name, category, description], i) => (
          <article className="product-card panel" key={name}>
            <span className="product-number">0{i + 1}</span>
            <span className="eyebrow">{category}</span>
            <h3>{name}</h3>
            <p>{description}</p>
            <a href="https://credresolve.com/" target="_blank" rel="noreferrer">
              Vendor product source
              <ArrowUpRight size={13} />
            </a>
          </article>
        ))}
      </div>
      <div className="two-column section-gap">
        <Panel title="Commercial boundaries">
          <div className="policy-list">
            {[
              "All prices require a custom commercial quote.",
              "The agent has no authority to approve discounts.",
              "No guaranteed recovery, compliance or deployment timeline.",
              "Legal, security and contractual questions route to a specialist.",
              "Vendor statements are attributed, not independently certified.",
            ].map((text) => (
              <div key={text}>
                <ShieldCheck size={16} />
                <p>{text}</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Integration status">
          <div className="integration-list">
            <div>
              <span>Primary model</span>
              <strong>{session.primary_model}</strong>
            </div>
            <div>
              <span>Fallback</span>
              <strong>{session.fallback_model}</strong>
            </div>
            <div>
              <span>Data persistence</span>
              <strong>
                {session.storage === "supabase"
                  ? "Supabase PostgreSQL"
                  : "Local JSON (development only)"}
              </strong>
            </div>
            <div>
              <span>Retrieval</span>
              <strong>
                {session.storage === "supabase"
                  ? "PostgreSQL full-text search"
                  : "Local lexical search"}
              </strong>
            </div>
            <div>
              <span>Outbound channel</span>
              <strong>Synthetic recipient simulators</strong>
            </div>
            <div>
              <span>Competitor source</span>
              <a
                href="https://www.dpdzero.com/"
                target="_blank"
                rel="noreferrer"
              >
                DPDzero official website
                <ArrowUpRight size={12} />
              </a>
            </div>
          </div>
        </Panel>
      </div>
      <div className="notice section-gap">
        Independent assignment prototype. It does not implement CredResolve's
        actual collection products, collect borrower debts, or claim an official
        integration.
      </div>
    </>
  );
}
