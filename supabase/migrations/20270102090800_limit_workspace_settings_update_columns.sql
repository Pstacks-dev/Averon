revoke update on public.organizations from authenticated;
grant update (name,currency_code,timezone) on public.organizations to authenticated;