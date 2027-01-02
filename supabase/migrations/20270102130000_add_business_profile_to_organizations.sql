alter table public.organizations
  add column if not exists business_type text,
  add column if not exists business_description text;
