-- Preserve secure first-owner onboarding and close the invitation revocation null-role edge case.
grant insert on public.organization_memberships to authenticated;
create policy memberships_insert_bootstrap_owner on public.organization_memberships
for insert to authenticated
with check (
  user_id=(select auth.uid())
  and role='owner'
  and status='active'
  and private.is_org_creator(organization_id)
);

create or replace function public.revoke_org_invitation(target_invitation_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare invite_org uuid; invite_role text; actor_role text;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select organization_id, role into invite_org, invite_role
    from public.organization_invitations
    where id=target_invitation_id and accepted_at is null and revoked_at is null for update;
  if invite_org is null then raise exception 'Invitation is no longer pending' using errcode='22023'; end if;
  select role into actor_role from public.organization_memberships
    where organization_id=invite_org and user_id=(select auth.uid()) and status='active';
  if actor_role is null or actor_role not in ('owner','admin') then
    raise exception 'Only workspace owners and admins can revoke invitations' using errcode='42501';
  end if;
  if actor_role='admin' and invite_role<>'member' then
    raise exception 'Admins can revoke member invitations only' using errcode='42501';
  end if;
  update public.organization_invitations set revoked_at=now() where id=target_invitation_id;
end;
$$;
revoke all on function public.revoke_org_invitation(uuid) from public,anon;
grant execute on function public.revoke_org_invitation(uuid) to authenticated;
