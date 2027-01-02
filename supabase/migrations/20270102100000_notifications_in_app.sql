create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('invitation_received', 'followup_scheduled')),
  title text not null check (char_length(title) between 1 and 180),
  body text not null default '' check (char_length(body) <= 1000),
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_unread_created_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;
create index notifications_org_created_idx
  on public.notifications (organization_id, created_at desc);

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy notifications_select_own
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_mark_own_read
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.notify_existing_invitee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invited_user_id uuid;
  organization_name text;
begin
  select u.id into invited_user_id
  from auth.users u
  where lower(u.email) = lower(new.email)
  limit 1;

  if invited_user_id is not null then
    select o.name into organization_name
    from public.organizations o
    where o.id = new.organization_id;

    insert into public.notifications (organization_id, user_id, event_type, title, body, metadata)
    values (
      new.organization_id,
      invited_user_id,
      'invitation_received',
      'Workspace invitation',
      coalesce(organization_name, 'A workspace') || ' invited you to join.',
      jsonb_build_object('invitation_id', new.id)
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_existing_invitee() from public, anon, authenticated;
drop trigger if exists organization_invitation_notify_invitee on public.organization_invitations;
create trigger organization_invitation_notify_invitee
  after insert on public.organization_invitations
  for each row execute function public.notify_existing_invitee();

create or replace function public.notify_followup_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.notifications (organization_id, user_id, event_type, title, body, metadata)
    values (
      new.organization_id,
      new.created_by,
      'followup_scheduled',
      'Follow-up scheduled',
      new.title,
      jsonb_build_object('followup_id', new.id, 'due_at', new.due_at)
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_followup_creator() from public, anon, authenticated;
drop trigger if exists customer_followup_notify_creator on public.customer_followups;
create trigger customer_followup_notify_creator
  after insert on public.customer_followups
  for each row execute function public.notify_followup_creator();
