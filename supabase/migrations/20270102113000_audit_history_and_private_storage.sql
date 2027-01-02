-- Private organization files and append-only business audit history.
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  entity_table text not null,
  entity_id uuid not null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create index audit_events_org_created_idx on public.audit_events (organization_id, created_at desc);
create index audit_events_org_entity_idx on public.audit_events (organization_id, entity_table, entity_id, created_at desc);

alter table public.audit_events enable row level security;
revoke all on public.audit_events from anon, authenticated;
grant select on public.audit_events to authenticated;

create policy "Owners and admins can read organization audit history"
on public.audit_events for select to authenticated
using (private.has_org_role(organization_id, array['owner','admin']));

create or replace function private.capture_audit_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb;
  new_row jsonb;
  target_org uuid;
  target_id uuid;
begin
  if tg_op = 'DELETE' then
    old_row := to_jsonb(old);
    target_org := (old_row ->> 'organization_id')::uuid;
    target_id := (old_row ->> 'id')::uuid;
  else
    new_row := to_jsonb(new);
    target_org := (new_row ->> 'organization_id')::uuid;
    target_id := (new_row ->> 'id')::uuid;
    if tg_op = 'UPDATE' then old_row := to_jsonb(old); end if;
  end if;

  insert into public.audit_events
    (organization_id, actor_id, entity_table, entity_id, action, before_data, after_data)
  values
    (target_org, (select auth.uid()), tg_table_name, target_id, tg_op, old_row, new_row);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function private.capture_audit_event() from public, anon, authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'customers','appointments','quotations','quotation_items','payments',
    'inventory_items','stock_movements','jobs','deliverables','approvals',
    'customer_followups'
  ] loop
    execute format('drop trigger if exists audit_row_change on public.%I', table_name);
    execute format(
      'create trigger audit_row_change after insert or update or delete on public.%I for each row execute function private.capture_audit_event()',
      table_name
    );
  end loop;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'organization-files',
  'organization-files',
  false,
  20971520,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/plain',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Organization members can read organization files"
on storage.objects for select to authenticated
using (
  bucket_id = 'organization-files'
  and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
  and private.is_org_member(((storage.foldername(name))[1])::uuid)
);

create policy "Organization members can upload organization files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'organization-files'
  and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
  and private.is_org_member(((storage.foldername(name))[1])::uuid)
);

create policy "Organization members can update organization files"
on storage.objects for update to authenticated
using (
  bucket_id = 'organization-files'
  and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
  and private.is_org_member(((storage.foldername(name))[1])::uuid)
)
with check (
  bucket_id = 'organization-files'
  and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
  and private.is_org_member(((storage.foldername(name))[1])::uuid)
);

create policy "Workspace admins can delete organization files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'organization-files'
  and (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
  and private.has_org_role(((storage.foldername(name))[1])::uuid, array['owner','admin'])
);
