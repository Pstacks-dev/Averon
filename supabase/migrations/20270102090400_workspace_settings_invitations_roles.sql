-- Workspace settings, invitation lifecycle, and role-aware access.
create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null check (email = lower(trim(email)) and email ~* '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$'),
  role text not null default 'member' check (role in ('admin','member')),
  token_hash text not null unique,
  invited_by uuid not null default auth.uid() references auth.users(id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organization_id,email)
);
create index organization_invitations_org_created_idx on public.organization_invitations(organization_id,created_at desc);
alter table public.organization_invitations enable row level security;
revoke all on public.organization_invitations from anon, authenticated;
grant select on public.organization_invitations to authenticated;
create policy organization_invitations_select_admin on public.organization_invitations for select to authenticated
using (private.has_org_role(organization_id,array['owner','admin']::text[]));

drop policy if exists memberships_insert_owner_or_admin on public.organization_memberships;
drop policy if exists memberships_delete_owner_or_admin on public.organization_memberships;
revoke insert, update, delete on public.organization_memberships from authenticated;
grant select on public.organization_memberships to authenticated;

grant update on public.organizations to authenticated;
create policy organizations_update_owner_or_admin on public.organizations for update to authenticated
using (private.has_org_role(id,array['owner','admin']::text[]))
with check (private.has_org_role(id,array['owner','admin']::text[]));

do $$
declare t text;
begin
  foreach t in array array['customers','appointments','quotations','quotation_items','payments','inventory_items','stock_movements','jobs','deliverables','approvals','customer_feedback','customer_followups']
  loop
    execute format('drop policy if exists %I on public.%I',t||'_delete_org_member',t);
    execute format('create policy %I on public.%I for delete to authenticated using (private.has_org_role(organization_id,array[''owner'',''admin'']::text[]))',t||'_delete_org_admin',t);
  end loop;
end $$;

create or replace function public.create_org_invitation(target_organization_id uuid, invite_email text, invite_role text default 'member')
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare clean_email text := lower(trim(invite_email)); raw_token text; invite_id uuid; expiry timestamptz; actor_role text;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if clean_email !~* '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$' then raise exception 'Enter a valid email address' using errcode='22023'; end if;
  if invite_role not in ('admin','member') then raise exception 'Invalid invitation role' using errcode='22023'; end if;
  select m.role into actor_role from public.organization_memberships m where m.organization_id=target_organization_id and m.user_id=(select auth.uid()) and m.status='active';
  if actor_role is null or actor_role not in ('owner','admin') then raise exception 'Only workspace owners and admins can invite people' using errcode='42501'; end if;
  if actor_role='admin' and invite_role<>'member' then raise exception 'Admins can invite members only' using errcode='42501'; end if;
  if exists(select 1 from public.organization_memberships m join auth.users u on u.id=m.user_id where m.organization_id=target_organization_id and lower(u.email)=clean_email and m.status='active') then
    raise exception 'This person is already an active workspace member' using errcode='23505';
  end if;
  raw_token := encode(extensions.gen_random_bytes(32),'hex'); expiry := now() + interval '7 days';
  insert into public.organization_invitations(organization_id,email,role,token_hash,invited_by,expires_at,accepted_at,revoked_at)
  values(target_organization_id,clean_email,invite_role,encode(extensions.digest(convert_to(raw_token,'UTF8'),'sha256'),'hex'),(select auth.uid()),expiry,null,null)
  on conflict (organization_id,email) do update set role=excluded.role,token_hash=excluded.token_hash,invited_by=excluded.invited_by,expires_at=excluded.expires_at,accepted_at=null,revoked_at=null,created_at=now()
  returning id into invite_id;
  return jsonb_build_object('id',invite_id,'token',raw_token,'expires_at',expiry);
end;
$$;

create or replace function public.accept_org_invitation(invite_token text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare invite public.organization_invitations%rowtype; caller_email text := lower(coalesce(auth.jwt()->>'email',''));
begin
  if (select auth.uid()) is null then raise exception 'Sign in before accepting this invitation' using errcode='42501'; end if;
  if invite_token is null or length(invite_token)<>64 then raise exception 'Invitation link is invalid' using errcode='22023'; end if;
  select * into invite from public.organization_invitations i
  where i.token_hash=encode(extensions.digest(convert_to(invite_token,'UTF8'),'sha256'),'hex') for update;
  if not found or invite.revoked_at is not null or invite.accepted_at is not null or invite.expires_at<=now() then
    raise exception 'This invitation is invalid, expired, or already used' using errcode='22023';
  end if;
  if caller_email='' or caller_email<>invite.email then raise exception 'Sign in with the email address this invitation was sent to' using errcode='42501'; end if;
  if exists(select 1 from public.organization_memberships m where m.organization_id=invite.organization_id and m.user_id=(select auth.uid())) then
    raise exception 'You already have a membership record for this workspace' using errcode='23505';
  end if;
  insert into public.organization_memberships(organization_id,user_id,role,status) values(invite.organization_id,(select auth.uid()),invite.role,'active');
  update public.organization_invitations set accepted_at=now() where id=invite.id;
  return invite.organization_id;
end;
$$;

create or replace function public.set_org_member_role(target_organization_id uuid,target_user_id uuid,new_role text)
returns void language plpgsql security definer set search_path = ''
as $$
declare actor_role text; target_role text; owner_count integer;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if new_role not in ('admin','member') then raise exception 'Role must be admin or member' using errcode='22023'; end if;
  select role into actor_role from public.organization_memberships where organization_id=target_organization_id and user_id=(select auth.uid()) and status='active';
  select role into target_role from public.organization_memberships where organization_id=target_organization_id and user_id=target_user_id and status='active' for update;
  if actor_role is null or actor_role not in ('owner','admin') or target_role is null then raise exception 'You do not have permission to change this membership' using errcode='42501'; end if;
  if target_role='owner' and actor_role<>'owner' then raise exception 'Only the owner can change an owner role' using errcode='42501'; end if;
  if actor_role='admin' and (target_role<>'member' or new_role<>'member') then raise exception 'Admins can manage member access only' using errcode='42501'; end if;
  if target_role='owner' then
    select count(*) into owner_count from public.organization_memberships where organization_id=target_organization_id and role='owner' and status='active';
    if owner_count<2 then raise exception 'Transfer ownership before changing the only owner' using errcode='23514'; end if;
  end if;
  update public.organization_memberships set role=new_role where organization_id=target_organization_id and user_id=target_user_id;
end;
$$;

create or replace function public.remove_org_member(target_organization_id uuid,target_user_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare actor_role text; target_role text; owner_count integer;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select role into actor_role from public.organization_memberships where organization_id=target_organization_id and user_id=(select auth.uid()) and status='active';
  select role into target_role from public.organization_memberships where organization_id=target_organization_id and user_id=target_user_id and status='active' for update;
  if actor_role is null or actor_role not in ('owner','admin') or target_role is null then raise exception 'You do not have permission to remove this member' using errcode='42501'; end if;
  if target_role='owner' then
    if actor_role<>'owner' then raise exception 'Only an owner can remove an owner' using errcode='42501'; end if;
    select count(*) into owner_count from public.organization_memberships where organization_id=target_organization_id and role='owner' and status='active';
    if owner_count<2 then raise exception 'The only owner cannot be removed' using errcode='23514'; end if;
  elsif target_role='admin' and actor_role<>'owner' then raise exception 'Only the owner can remove an admin' using errcode='42501';
  end if;
  if target_user_id=(select auth.uid()) and target_role='owner' then raise exception 'Transfer ownership before leaving this workspace' using errcode='23514'; end if;
  delete from public.organization_memberships where organization_id=target_organization_id and user_id=target_user_id;
end;
$$;

revoke all on function public.create_org_invitation(uuid,text,text) from public,anon;
revoke all on function public.accept_org_invitation(text) from public,anon;
revoke all on function public.set_org_member_role(uuid,uuid,text) from public,anon;
revoke all on function public.remove_org_member(uuid,uuid) from public,anon;
grant execute on function public.create_org_invitation(uuid,text,text) to authenticated;
grant execute on function public.accept_org_invitation(text) to authenticated;
grant execute on function public.set_org_member_role(uuid,uuid,text) to authenticated;
grant execute on function public.remove_org_member(uuid,uuid) to authenticated;
