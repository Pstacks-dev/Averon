create index if not exists customer_followups_created_by_idx on public.customer_followups (created_by);
create index if not exists customer_followups_customer_org_idx on public.customer_followups (customer_id, organization_id);
create index if not exists organization_invitations_invited_by_idx on public.organization_invitations (invited_by);
