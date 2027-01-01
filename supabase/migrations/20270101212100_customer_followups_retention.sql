create table public.customer_followups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  customer_id uuid not null,
  title text not null check (length(trim(title)) between 1 and 180),
  channel text not null default 'email' check (channel in ('email','phone','whatsapp','meeting','other')),
  due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','completed','cancelled')),
  notes text,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint followups_customer_org_fk foreign key(customer_id,organization_id)
    references public.customers(id,organization_id) on delete cascade
);
alter table public.customer_followups enable row level security;
create policy customer_followups_select_org_member on public.customer_followups for select to authenticated using (private.is_org_member(organization_id));
create policy customer_followups_insert_org_member on public.customer_followups for insert to authenticated with check (private.is_org_member(organization_id));
create policy customer_followups_update_org_member on public.customer_followups for update to authenticated using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id));
create policy customer_followups_delete_org_member on public.customer_followups for delete to authenticated using (private.is_org_member(organization_id));
grant select,insert,update,delete on public.customer_followups to authenticated;
create index idx_customer_followups_org_due on public.customer_followups(organization_id,due_at) where status='pending';