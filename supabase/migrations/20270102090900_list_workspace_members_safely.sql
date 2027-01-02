create or replace function public.list_org_members(target_organization_id uuid)
returns table(user_id uuid,email text,role text,status text,created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, u.email::text, m.role, m.status, m.created_at
  from public.organization_memberships m
  join auth.users u on u.id=m.user_id
  where m.organization_id=target_organization_id
    and m.status='active'
    and private.is_org_member(target_organization_id)
  order by m.created_at asc;
$$;
revoke all on function public.list_org_members(uuid) from public,anon;
grant execute on function public.list_org_members(uuid) to authenticated;
