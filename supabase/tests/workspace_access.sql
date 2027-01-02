-- Workspace authorization regression checks.
-- Run against a non-production test project with Supabase SQL Editor or CLI.
do $$
begin
  if not ('person@example.com' ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') then
    raise exception 'Invitation email validation rejected a valid address';
  end if;
  if has_column_privilege('authenticated','public.organization_invitations','token_hash','SELECT') then
    raise exception 'Authenticated clients can read invitation token hashes';
  end if;
  if has_function_privilege('anon','public.create_org_invitation(uuid,text,text)','EXECUTE') then
    raise exception 'Anonymous role can create invitations';
  end if;
  if has_function_privilege('anon','public.transfer_org_ownership(uuid,uuid)','EXECUTE') then
    raise exception 'Anonymous role can transfer workspace ownership';
  end if;
  if not has_function_privilege('authenticated','public.transfer_org_ownership(uuid,uuid)','EXECUTE') then
    raise exception 'Authenticated role cannot call the ownership transfer RPC';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.organization_memberships'::regclass) then
    raise exception 'Membership RLS is not enabled';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.organization_invitations'::regclass) then
    raise exception 'Invitation RLS is not enabled';
  end if;
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='transfer_org_ownership'
      and pg_get_function_identity_arguments(p.oid)='target_organization_id uuid, new_owner_user_id uuid'
  ) then
    raise exception 'Ownership transfer RPC is missing';
  end if;
end $$;
