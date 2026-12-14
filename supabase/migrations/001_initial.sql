-- Execute once in the Supabase SQL editor. All application access is server-side.
create table if not exists public.leads (
  id text primary key, name text not null, email text not null unique,
  company text not null, segment text not null,
  stage text not null default 'New' check (stage in ('New','Engaged','Qualified','Demo booked','Lost','Opted out','Escalated')),
  score integer not null default 0 check (score between 0 and 100),
  consent boolean not null default false,
  preferred_channel text not null default 'email_simulator' check (preferred_channel in ('web','email_simulator','whatsapp_simulator')),
  timezone text not null default 'Asia/Kolkata', facts jsonb not null default '{}', summary text not null default '',
  objections text[] not null default '{}', recommended_product text not null default '',
  next_step text not null default '', lost_reason text not null default '', synthetic boolean not null default true check(synthetic),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.messages (
  id text primary key, lead_id text not null references public.leads(id),
  role text not null check(role in ('user','assistant')), content text not null,
  channel text not null, sources jsonb not null default '[]', model text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.bookings (
  id text primary key, lead_id text not null references public.leads(id), slot timestamptz not null,
  confirmation text not null unique, status text not null check(status in ('confirmed','cancelled')), created_at timestamptz not null default now()
);
create unique index if not exists confirmed_slot on public.bookings(slot) where status='confirmed';
create unique index if not exists confirmed_lead on public.bookings(lead_id) where status='confirmed';
create table if not exists public.followups (
  id text primary key, lead_id text not null references public.leads(id), due_at timestamptz not null,
  attempt integer not null check(attempt between 1 and 3),
  status text not null check(status in ('pending','processing','delivered','suppressed','failed')),
  channel text not null check(channel in ('email_simulator','whatsapp_simulator')),
  reason text not null, content text not null default '', idempotency_key text not null unique,
  claimed_at timestamptz, delivered_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.knowledge (
  id text primary key, title text not null, content text not null, source_url text not null,
  tags text[] not null default '{}', kind text not null, updated_at timestamptz not null default now(), created_at timestamptz not null default now(),
  search_vector tsvector generated always as (setweight(to_tsvector('english', coalesce(title,'')), 'A') || setweight(to_tsvector('english', coalesce(content,'')), 'B')) stored
);
create index if not exists knowledge_search on public.knowledge using gin(search_vector);
create table if not exists public.events (
  id text primary key, lead_id text references public.leads(id), type text not null,
  detail text not null, data jsonb not null default '{}', created_at timestamptz not null default now()
);
create table if not exists public.llm_calls (
  id text primary key, lead_id text references public.leads(id), model text not null, purpose text not null,
  input_tokens integer not null default 0, output_tokens integer not null default 0,
  latency_ms integer not null, estimated_cost_usd numeric not null default 0,
  actual_cost_usd numeric, success boolean not null, error text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.reports (
  id text primary key, report_date text not null unique, metrics jsonb not null,
  narrative text not null, recommendations jsonb not null default '[]', generation_mode text not null,
  delivered_to text not null, created_at timestamptz not null default now()
);
create table if not exists public.reviews (
  id text primary key, lead_id text not null references public.leads(id), reason text not null,
  status text not null check(status in ('open','correct','incorrect')), note text not null default '', created_at timestamptz not null default now()
);
create index if not exists messages_lead on public.messages(lead_id,created_at);
create index if not exists due_followups on public.followups(status,due_at);
grant usage on schema public to service_role;
grant select,insert,update,delete on public.leads,public.messages,public.bookings,public.followups,public.knowledge,public.events,public.llm_calls,public.reports,public.reviews to service_role;

-- Default-deny RLS; only the server's service-role key may access these tables.
alter table public.leads enable row level security;
alter table public.messages enable row level security;
alter table public.bookings enable row level security;
alter table public.followups enable row level security;
alter table public.knowledge enable row level security;
alter table public.events enable row level security;
alter table public.llm_calls enable row level security;
alter table public.reports enable row level security;
alter table public.reviews enable row level security;

create or replace function public.search_knowledge(p_query text, p_limit int default 3)
returns setof public.knowledge language sql stable security invoker set search_path=public as $$
  select k.* from knowledge k
  where k.search_vector @@ websearch_to_tsquery('english',p_query)
     or exists(select 1 from unnest(k.tags) tag where lower(p_query) like '%' || tag || '%')
  order by (ts_rank(k.search_vector,websearch_to_tsquery('english',p_query)) +
    (select count(*)::float from unnest(k.tags) tag where lower(p_query) like '%' || tag || '%')) desc
  limit least(p_limit,5);
$$;

create or replace function public.book_demo(p_lead_id text, p_slot timestamptz)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare l leads; b bookings;
begin
  select * into l from leads where id=p_lead_id for update;
  if not found then raise exception 'Lead not found'; end if;
  if l.stage in ('Opted out','Lost','Escalated') then raise exception 'Lead is not available for booking'; end if;
  select * into b from bookings where lead_id=p_lead_id and status='confirmed';
  if found then return to_jsonb(b); end if;
  if p_slot <= now() then raise exception 'Choose a future slot'; end if;
  insert into bookings values(gen_random_uuid()::text,p_lead_id,p_slot,'CR-'||upper(substr(gen_random_uuid()::text,1,8)),'confirmed',now()) returning * into b;
  update leads set stage='Demo booked',next_step='Attend confirmed discovery session',updated_at=now() where id=p_lead_id;
  update followups set status='suppressed',reason='Demo already booked' where lead_id=p_lead_id and status in ('pending','processing');
  return to_jsonb(b);
end $$;

create or replace function public.stop_lead(p_lead_id text,p_stage text,p_reason text)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare l leads;
begin
  if p_stage not in ('Opted out','Lost','Escalated') then raise exception 'Invalid stop stage'; end if;
  select * into l from leads where id=p_lead_id for update;
  if not found then raise exception 'Lead not found'; end if;
  update leads set stage=p_stage,consent=case when p_stage='Opted out' then false else consent end,
    next_step=p_reason,lost_reason=case when p_stage='Lost' then p_reason else lost_reason end,updated_at=now()
    where id=p_lead_id returning * into l;
  update followups set status='suppressed',reason=p_reason where lead_id=p_lead_id and status in ('pending','processing');
  return to_jsonb(l);
end $$;

create or replace function public.claim_followup(p_id text,p_now timestamptz)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare f followups;
begin
  update followups set status='processing',claimed_at=p_now where id=p_id and due_at<=p_now
    and (status='pending' or (status='processing' and claimed_at < p_now - interval '2 minutes')) returning * into f;
  if not found then return null; end if;
  return to_jsonb(f);
end $$;

create or replace function public.deliver_followup(p_id text,p_content text,p_model text,p_now timestamptz)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare f followups; l leads; why text;
begin
  select * into f from followups where id=p_id;
  if not found then return jsonb_build_object('delivered',false,'reason','Job not found'); end if;
  -- Use the same lead-then-job lock order as stop_lead to avoid deadlocks.
  select * into l from leads where id=f.lead_id for update;
  select * into f from followups where id=p_id for update;
  if not found or f.status<>'processing' then return jsonb_build_object('delivered',false,'reason','Job not claimed or already completed'); end if;
  if not l.consent then why:='No consent or opted out';
  elsif l.stage in ('Opted out','Lost','Escalated','Demo booked') then why:='Lead is no longer eligible';
  elsif exists(select 1 from followups where lead_id=l.id and status='delivered' and delivered_at>p_now-interval '1 day') then why:='Daily frequency cap';
  end if;
  if why is not null then
    update followups set status='suppressed',reason=why where id=p_id;
    return jsonb_build_object('delivered',false,'reason',why);
  end if;
  if f.channel not in ('email_simulator','whatsapp_simulator') then raise exception 'Only simulated delivery is supported'; end if;
  update followups set status='delivered',delivered_at=p_now,content=p_content where id=p_id;
  insert into messages values('followup-message-'||f.id,f.lead_id,'assistant',p_content,f.channel,'[]',p_model,p_now);
  return jsonb_build_object('delivered',true,'reason','Delivered to synthetic recipient inbox');
end $$;

-- RPC execution is never exposed to anonymous or authenticated browser roles.
revoke execute on function public.search_knowledge(text,int) from public,anon,authenticated;
revoke execute on function public.book_demo(text,timestamptz) from public,anon,authenticated;
revoke execute on function public.stop_lead(text,text,text) from public,anon,authenticated;
revoke execute on function public.claim_followup(text,timestamptz) from public,anon,authenticated;
revoke execute on function public.deliver_followup(text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.search_knowledge(text,int) to service_role;
grant execute on function public.book_demo(text,timestamptz) to service_role;
grant execute on function public.stop_lead(text,text,text) to service_role;
grant execute on function public.claim_followup(text,timestamptz) to service_role;
grant execute on function public.deliver_followup(text,text,text,timestamptz) to service_role;
