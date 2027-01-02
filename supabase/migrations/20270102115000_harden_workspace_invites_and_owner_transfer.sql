-- Harden invitation validation, restrict browser-visible invitation columns,
-- serialize membership changes, and support explicit ownership transfer.
alter table public.organization_invitations drop constraint organization_invitations_email_check;
alter table public.organization_invitations add constraint organization_invitations_email_check
  check (email=lower(trim(email)) and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');
revoke select on public.organization_invitations from authenticated;
grant select (id,organization_id,email,role,invited_by,expires_at,accepted_at,revoked_at,created_at)
  on public.organization_invitations to authenticated;

create or replace function public.create_org_invitation(target_organization_id uuid,invite_email text,invite_role text default 'member')
returns jsonb language plpgsql security definer set search_path=''
as $$
declare clean_email text:=lower(trim(invite_email)); raw_token text; invite_id uuid; expiry timestamptz; actor_role text;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if clean_email is null or clean_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Enter a valid email address' using errcode='22023'; end if;
 if invite_role not in ('admin','member') then raise exception 'Invalid invitation role' using errcode='22023'; end if;
 select m.role into actor_role from public.organization_memberships m where m.organization_id=target_organization_id and m.user_id=(select auth.uid()) and m.status='active';
 if actor_role is null or actor_role not in ('owner','admin') then raise exception 'Only workspace owners and admins can invite people' using errcode='42501'; end if;
 if actor_role='admin' and invite_role<>'member' then raise exception 'Admins can invite members only' using errcode='42501'; end if;
 if exists(select 1 from public.organization_memberships m join auth.users u on u.id=m.user_id where m.organization_id=target_organization_id and lower(u.email)=clean_email and m.status='active') then
  raise exception 'This person is already an active workspace member' using errcode='23505';
 end if;
 raw_token:=encode(extensions.gen_random_bytes(32),'hex'); expiry:=now()+interval '7 days';
 insert into public.organization_invitations(organization_id,email,role,token_hash,invited_by,expires_at,accepted_at,revoked_at)
 values(target_organization_id,clean_email,invite_role,encode(extensions.digest(convert_to(raw_token,'UTF8'),'sha256'),'hex'),(select auth.uid()),expiry,null,null)
 on conflict(organization_id,email) do update set role=excluded.role,token_hash=excluded.token_hash,invited_by=excluded.invited_by,expires_at=excluded.expires_at,accepted_at=null,revoked_at=null,created_at=now()
 returning id into invite_id;
 return jsonb_build_object('id',invite_id,'token',raw_token,'expires_at',expiry);
end;
$$;

create or replace function public.set_org_member_role(target_organization_id uuid,target_user_id uuid,new_role text)
returns void language plpgsql security definer set search_path=''
as $$
declare actor_role text; target_role text; owner_count integer;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if new_role not in ('admin','member') then raise exception 'Role must be admin or member' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(target_organization_id::text,0));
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
returns void language plpgsql security definer set search_path=''
as $$
declare actor_role text; target_role text; owner_count integer;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(target_organization_id::text,0));
 select role into actor_role from public.organization_memberships where organization_id=target_organization_id and user_id=(select auth.uid()) and status='active';
 select role into target_role from public.organization_memberships where organization_id=target_organization_id and user_id=target_user_id and status='active' for update;
 if actor_role is null or actor_role not in ('owner','admin') or target_role is null then raise exception 'You do not have permission to remove this member' using errcode='42501'; end if;
 if target_role='owner' then
  if actor_role<>'owner' then raise exception 'Only an owner can remove an owner' using errcode='42501'; end if;
  select count(*) into owner_count from public.organization_memberships where organization_id=target_organization_id and role='owner' and status='active';
  if owner_count<2 then raise exception 'The only owner cannot be removed' using errcode='23514'; end if;
  if target_user_id=(select auth.uid()) then raise exception 'Transfer ownership before leaving this workspace' using errcode='23514'; end if;
 elsif target_role='admin' and actor_role<>'owner' then
  raise exception 'Only the owner can remove an admin' using errcode='42501';
 end if;
 delete from public.organization_memberships where organization_id=target_organization_id and user_id=target_user_id;
end;
$$;

create or replace function public.transfer_org_ownership(target_organization_id uuid,new_owner_user_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
declare actor_role text; target_role text;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if new_owner_user_id=(select auth.uid()) then raise exception 'Choose another active member to receive ownership' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(target_organization_id::text,0));
 select role into actor_role from public.organization_memberships where organization_id=target_organization_id and user_id=(select auth.uid()) and status='active' for update;
 select role into target_role from public.organization_memberships where organization_id=target_organization_id and user_id=new_owner_user_id and status='active' for update;
 if actor_role is distinct from 'owner' then raise exception 'Only the current workspace owner can transfer ownership' using errcode='42501'; end if;
 if target_role is null then raise exception 'The new owner must already be an active workspace member' using errcode='22023'; end if;
 update public.organization_memberships set role='admin' where organization_id=target_organization_id and user_id=(select auth.uid()) and role='owner';
 update public.organization_memberships set role='owner' where organization_id=target_organization_id and user_id=new_owner_user_id;
end;
$$;

revoke all on function public.create_org_invitation(uuid,text,text) from public,anon;
revoke all on function public.set_org_member_role(uuid,uuid,text) from public,anon;
revoke all on function public.remove_org_member(uuid,uuid) from public,anon;
revoke all on function public.transfer_org_ownership(uuid,uuid) from public,anon;
grant execute on function public.create_org_invitation(uuid,text,text) to authenticated;
grant execute on function public.set_org_member_role(uuid,uuid,text) to authenticated;
grant execute on function public.remove_org_member(uuid,uuid) to authenticated;
grant execute on function public.transfer_org_ownership(uuid,uuid) to authenticated;
revoke all on function private.is_org_member(uuid) from public,anon;
revoke all on function private.has_org_role(uuid,text[]) from public,anon;
revoke all on function private.is_org_creator(uuid) from public,anon;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid,text[]) to authenticated;
grant execute on function private.is_org_creator(uuid) to authenticated;