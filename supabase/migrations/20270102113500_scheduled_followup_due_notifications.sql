alter table public.customer_followups add column if not exists reminder_sent_at timestamptz;
create index if not exists customer_followups_due_pending_idx on public.customer_followups (due_at) where status = 'pending' and reminder_sent_at is null;
alter table public.notifications drop constraint if exists notifications_event_type_check;
alter table public.notifications add constraint notifications_event_type_check check (event_type in ('invitation_received','followup_scheduled','followup_due'));
create or replace function private.enqueue_due_followup_notifications()
returns integer language plpgsql security definer set search_path = ''
as $$
declare inserted_count integer;
begin
  with due as (
    update public.customer_followups f set reminder_sent_at = now()
    where f.status = 'pending' and f.due_at <= now() and f.reminder_sent_at is null
    returning f.id, f.organization_id, f.created_by, f.title, f.due_at
  ), created as (
    insert into public.notifications (organization_id,user_id,event_type,title,body,metadata)
    select d.organization_id,d.created_by,'followup_due','Follow-up due',d.title,jsonb_build_object('followup_id',d.id,'due_at',d.due_at)
    from due d returning id
  )
  select count(*) into inserted_count from created;
  return coalesce(inserted_count,0);
end;
$$;
revoke all on function private.enqueue_due_followup_notifications() from public, anon, authenticated;
create extension if not exists pg_cron with schema pg_catalog;
select cron.unschedule(jobid) from cron.job where jobname = 'averon-followup-due-notifications';
select cron.schedule('averon-followup-due-notifications','*/15 * * * *','select private.enqueue_due_followup_notifications();');
