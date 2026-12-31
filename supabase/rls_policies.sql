-- Dear 2027 — Letters to the Sky
-- Hardened Supabase Row Level Security (RLS) Policies

alter table public.wishes enable row level security;
alter table public.reactions enable row level security;
alter table public.reports enable row level security;
alter table public.visitor_sessions enable row level security;
alter table public.event_settings enable row level security;
alter table public.admin_users enable row level security;

-- Helper: verify authenticated user is listed in admin_users
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

-- WISHES policies
drop policy if exists "Public can read approved wishes" on public.wishes;
create policy "Public can read approved wishes"
  on public.wishes for select
  using (moderation_status = 'approved' or public.is_admin());

drop policy if exists "Public can insert valid wishes" on public.wishes;
create policy "Public can insert valid wishes"
  on public.wishes for insert
  with check (
    reaction_count = 0
    and report_count = 0
    and moderation_status in ('approved', 'pending')
    and exists (
      select 1 from public.event_settings s
      where s.id = 1
        and s.submissions_enabled = true
        and (s.auto_approve = true or moderation_status = 'pending')
    )
  );

drop policy if exists "Admins can update wishes" on public.wishes;
create policy "Admins can update wishes"
  on public.wishes for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete wishes" on public.wishes;
create policy "Admins can delete wishes"
  on public.wishes for delete
  using (public.is_admin());

-- REACTIONS policies
drop policy if exists "Public can insert reactions for approved wishes" on public.reactions;
create policy "Public can insert reactions for approved wishes"
  on public.reactions for insert
  with check (
    exists (
      select 1 from public.wishes w
      where w.id = wish_id and w.moderation_status = 'approved'
    )
  );

drop policy if exists "Admins can view reactions" on public.reactions;
create policy "Admins can view reactions"
  on public.reactions for select
  using (public.is_admin());

drop policy if exists "Admins can delete reactions" on public.reactions;
create policy "Admins can delete reactions"
  on public.reactions for delete
  using (public.is_admin());

-- REPORTS policies (write-only for public, readable/manageable only by admins)
drop policy if exists "Public can submit reports for approved wishes" on public.reports;
create policy "Public can submit reports for approved wishes"
  on public.reports for insert
  with check (
    status = 'open'
    and exists (
      select 1 from public.wishes w
      where w.id = wish_id and w.moderation_status = 'approved'
    )
  );

drop policy if exists "Admins can read reports" on public.reports;
create policy "Admins can read reports"
  on public.reports for select
  using (public.is_admin());

drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can update reports"
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete reports" on public.reports;
create policy "Admins can delete reports"
  on public.reports for delete
  using (public.is_admin());

-- VISITOR SESSIONS policies
drop policy if exists "Public can create anonymous visitor session" on public.visitor_sessions;
create policy "Public can create anonymous visitor session"
  on public.visitor_sessions for insert
  with check (true);

drop policy if exists "Admins can read visitor sessions" on public.visitor_sessions;
create policy "Admins can read visitor sessions"
  on public.visitor_sessions for select
  using (public.is_admin());

-- EVENT SETTINGS policies
drop policy if exists "Public can read event settings" on public.event_settings;
create policy "Public can read event settings"
  on public.event_settings for select
  using (true);

drop policy if exists "Admins can update event settings" on public.event_settings;
create policy "Admins can update event settings"
  on public.event_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- ADMIN USERS policies
drop policy if exists "Admins can read admin allowlist" on public.admin_users;
create policy "Admins can read admin allowlist"
  on public.admin_users for select
  using (public.is_admin() or user_id = auth.uid());

drop policy if exists "Admins can manage admin allowlist" on public.admin_users;
create policy "Admins can manage admin allowlist"
  on public.admin_users for all
  using (public.is_admin())
  with check (public.is_admin());
