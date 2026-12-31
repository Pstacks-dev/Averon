create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.organizations (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name)) between 2 and 120),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 currency_code char(3) not null default 'NGN',
 timezone text not null default 'Africa/Lagos',
 created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 unique (id, created_by)
);
create table public.organization_memberships (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','admin','member')),
 status text not null default 'active' check (status in ('invited','active','suspended')),
 created_at timestamptz not null default now(),
 unique (organization_id,user_id), unique (id,organization_id)
);
create or replace function private.is_org_member(target_org uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists (select 1 from public.organization_memberships m where m.organization_id=target_org and m.user_id=(select auth.uid()) and m.status='active'); $$;
create or replace function private.has_org_role(target_org uuid, allowed_roles text[])
returns boolean language sql stable security definer set search_path=''
as $$ select exists (select 1 from public.organization_memberships m where m.organization_id=target_org and m.user_id=(select auth.uid()) and m.status='active' and m.role=any(allowed_roles)); $$;
revoke all on function private.is_org_member(uuid) from public,anon;
revoke all on function private.has_org_role(uuid,text[]) from public,anon;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid,text[]) to authenticated;

create table public.customers (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 180), email text, phone text, company text, address text, notes text, source text,
 created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), unique(id,organization_id)
);
create table public.appointments (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 customer_id uuid not null, title text not null, description text, starts_at timestamptz not null, ends_at timestamptz not null,
 status text not null default 'scheduled' check(status in ('scheduled','confirmed','completed','cancelled','no_show')),
 assigned_to uuid references auth.users(id) on delete set null, cancellation_reason text,
 created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), unique(id,organization_id), check(ends_at>starts_at),
 constraint appointments_customer_org_fk foreign key(customer_id,organization_id) references public.customers(id,organization_id) on delete restrict
);
create table public.quotations (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 customer_id uuid not null, quote_number text not null,
 status text not null default 'draft' check(status in ('draft','sent','accepted','rejected','expired','cancelled')),
 currency_code char(3) not null default 'NGN', subtotal numeric(14,2) not null default 0 check(subtotal>=0),
 discount_amount numeric(14,2) not null default 0 check(discount_amount>=0), tax_amount numeric(14,2) not null default 0 check(tax_amount>=0),
 total numeric(14,2) not null default 0 check(total>=0), valid_until date, notes text, accepted_at timestamptz,
 created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), unique(organization_id,quote_number), unique(id,organization_id),
 constraint quotations_customer_org_fk foreign key(customer_id,organization_id) references public.customers(id,organization_id) on delete restrict
);
create table public.quotation_items (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 quotation_id uuid not null, description text not null, quantity numeric(14,3) not null default 1 check(quantity>0),
 unit_price numeric(14,2) not null default 0 check(unit_price>=0), line_total numeric(14,2) not null default 0 check(line_total>=0),
 created_at timestamptz not null default now(),
 constraint quotation_items_quote_org_fk foreign key(quotation_id,organization_id) references public.quotations(id,organization_id) on delete cascade
);
create table public.payments (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 customer_id uuid not null, quotation_id uuid, amount numeric(14,2) not null check(amount>0), currency_code char(3) not null default 'NGN',
 method text check(method in ('cash','bank_transfer','card','mobile_money','other')),
 status text not null default 'recorded' check(status in ('pending','recorded','failed','refunded')),
 reference text, paid_at timestamptz not null default now(), notes text,
 created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(), unique(id,organization_id),
 constraint payments_customer_org_fk foreign key(customer_id,organization_id) references public.customers(id,organization_id) on delete restrict,
 constraint payments_quote_org_fk foreign key(quotation_id,organization_id) references public.quotations(id,organization_id) on delete restrict
);
create table public.inventory_items (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null, sku text, description text, unit text not null default 'unit', quantity_on_hand numeric(14,3) not null default 0,
 reorder_level numeric(14,3) not null default 0, unit_cost numeric(14,2) not null default 0, active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,organization_id),
 unique(organization_id,sku), check(quantity_on_hand>=0), check(reorder_level>=0), check(unit_cost>=0)
);
create table public.stock_movements (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 inventory_item_id uuid not null, movement_type text not null check(movement_type in ('opening','purchase','sale','adjustment','return','job_usage')),
 quantity_delta numeric(14,3) not null check(quantity_delta<>0), reference text, notes text,
 created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(),
 constraint stock_movements_item_org_fk foreign key(inventory_item_id,organization_id) references public.inventory_items(id,organization_id) on delete restrict
);
create table public.jobs (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 customer_id uuid not null, appointment_id uuid, quotation_id uuid, title text not null, description text,
 status text not null default 'queued' check(status in ('queued','scheduled','in_progress','blocked','completed','cancelled')),
 priority text not null default 'normal' check(priority in ('low','normal','high','urgent')), due_at timestamptz, completed_at timestamptz,
 assigned_to uuid references auth.users(id) on delete set null, created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,organization_id),
 constraint jobs_customer_org_fk foreign key(customer_id,organization_id) references public.customers(id,organization_id) on delete restrict,
 constraint jobs_appointment_org_fk foreign key(appointment_id,organization_id) references public.appointments(id,organization_id) on delete set null,
 constraint jobs_quotation_org_fk foreign key(quotation_id,organization_id) references public.quotations(id,organization_id) on delete set null
);
create table public.deliverables (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 job_id uuid not null, title text not null, description text, file_url text,
 status text not null default 'draft' check(status in ('draft','submitted','approved','revision_requested')),
 submitted_at timestamptz, created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,organization_id),
 constraint deliverables_job_org_fk foreign key(job_id,organization_id) references public.jobs(id,organization_id) on delete cascade
);
create table public.approvals (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 deliverable_id uuid not null, requested_by uuid not null default auth.uid() references auth.users(id),
 reviewed_by uuid references auth.users(id), status text not null default 'pending' check(status in ('pending','approved','revision_requested','rejected')),
 feedback text, requested_at timestamptz not null default now(), reviewed_at timestamptz,
 constraint approvals_deliverable_org_fk foreign key(deliverable_id,organization_id) references public.deliverables(id,organization_id) on delete cascade
);
create table public.customer_feedback (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 customer_id uuid not null, job_id uuid, rating smallint check(rating between 1 and 5), comment text, channel text,
 received_at timestamptz not null default now(), created_at timestamptz not null default now(),
 constraint feedback_customer_org_fk foreign key(customer_id,organization_id) references public.customers(id,organization_id) on delete cascade,
 constraint feedback_job_org_fk foreign key(job_id,organization_id) references public.jobs(id,organization_id) on delete set null
);

alter table public.organizations enable row level security;
alter table public.organization_memberships enable row level security;
create policy "organizations_select_member" on public.organizations for select to authenticated using(private.is_org_member(id));
create policy "organizations_insert_creator" on public.organizations for insert to authenticated with check(created_by=(select auth.uid()));
create policy "organizations_delete_owner" on public.organizations for delete to authenticated using(private.has_org_role(id,array['owner']::text[]));
create policy "memberships_select_member_or_self" on public.organization_memberships for select to authenticated using(user_id=(select auth.uid()) or private.is_org_member(organization_id));
create policy "memberships_insert_owner_or_admin" on public.organization_memberships for insert to authenticated with check(
 (user_id=(select auth.uid()) and role='owner' and exists(select 1 from public.organizations o where o.id=organization_id and o.created_by=(select auth.uid())))
 or (private.has_org_role(organization_id,array['owner','admin']::text[]) and (role<>'owner' or private.has_org_role(organization_id,array['owner']::text[])))
);
create policy "memberships_delete_owner_or_admin" on public.organization_memberships for delete to authenticated using(private.has_org_role(organization_id,array['owner','admin']::text[]));

do $$
declare t text;
begin
 foreach t in array array['customers','appointments','quotations','quotation_items','payments','inventory_items','stock_movements','jobs','deliverables','approvals','customer_feedback']
 loop
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy %I on public.%I for select to authenticated using(private.is_org_member(organization_id))',t||'_select_org_member',t);
  execute format('create policy %I on public.%I for insert to authenticated with check(private.is_org_member(organization_id))',t||'_insert_org_member',t);
  execute format('create policy %I on public.%I for update to authenticated using(private.is_org_member(organization_id)) with check(private.is_org_member(organization_id))',t||'_update_org_member',t);
  execute format('create policy %I on public.%I for delete to authenticated using(private.is_org_member(organization_id))',t||'_delete_org_member',t);
 end loop;
end $$;
revoke all on all tables in schema public from anon;
grant select,insert,delete on public.organizations to authenticated;
grant select,insert,delete on public.organization_memberships to authenticated;
grant select,insert,update,delete on public.customers,public.appointments,public.quotations,public.quotation_items,public.payments,public.inventory_items,public.stock_movements,public.jobs,public.deliverables,public.approvals,public.customer_feedback to authenticated;
