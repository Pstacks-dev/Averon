create or replace function private.is_org_creator(target_org uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.organizations o where o.id=target_org and o.created_by=(select auth.uid())); $$;
revoke all on function private.is_org_creator(uuid) from public,anon;
grant execute on function private.is_org_creator(uuid) to authenticated;
drop policy if exists "organizations_select_member" on public.organizations;
create policy "organizations_select_member_or_creator" on public.organizations for select to authenticated
using(private.is_org_member(id) or created_by=(select auth.uid()));
drop policy if exists "memberships_insert_owner_or_admin" on public.organization_memberships;
create policy "memberships_insert_owner_or_admin" on public.organization_memberships for insert to authenticated with check(
 (user_id=(select auth.uid()) and role='owner' and private.is_org_creator(organization_id))
 or (private.has_org_role(organization_id,array['owner','admin']::text[]) and (role<>'owner' or private.has_org_role(organization_id,array['owner']::text[])))
);
alter table public.jobs drop constraint if exists jobs_appointment_org_fk;
alter table public.jobs add constraint jobs_appointment_org_fk foreign key(appointment_id,organization_id)
references public.appointments(id,organization_id) on delete set null (appointment_id);
alter table public.jobs drop constraint if exists jobs_quotation_org_fk;
alter table public.jobs add constraint jobs_quotation_org_fk foreign key(quotation_id,organization_id)
references public.quotations(id,organization_id) on delete set null (quotation_id);
alter table public.customer_feedback drop constraint if exists feedback_job_org_fk;
alter table public.customer_feedback add constraint feedback_job_org_fk foreign key(job_id,organization_id)
references public.jobs(id,organization_id) on delete set null (job_id);
