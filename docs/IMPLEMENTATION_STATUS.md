# Averon implementation status

Last updated: 2027-01-01

## Working in the deployed web app

- Email OTP and Google OAuth client flows are implemented. Provider delivery/credentials remain dashboard configuration tasks.
- Authenticated first-run workspace creation creates an organization and owner membership.
- Dashboard metrics read live customers, appointments, jobs, payments and quotation totals from Supabase.
- Customer directory: create, list, search, edit and archive/delete.
- Appointments: schedule, list, search, edit and delete.
- Quotations: create with line items, list, search, update status and delete.
- Payments: record, list, search, update status and delete.
- Inventory: create, edit, archive, search and adjust stock.
- Stock adjustments use the atomic `public.adjust_inventory_stock` function, which updates stock and records the movement in one transaction.
- Jobs: create, list, search, edit and delete, with status, priority and due date.
- Deliverables and approvals: create deliverables, submit for approval, approve or request revisions.
- Customer follow-ups: schedule, list, complete and delete retention reminders.

## Database and security

- 13 public business tables have row-level security enabled.
- Organization-owned tables use organization membership policies.
- Customer follow-ups have their own RLS policies and due-date index.
- Atomic stock adjustment function runs as security invoker and is executable by authenticated users only.
- Supabase security checks currently report one warning: leaked-password protection is disabled. Averon uses passwordless OTP/Google flows, but the project-wide setting remains a dashboard hardening item.

## Automated validation

- Vercel production build: READY.
- GitHub Actions CI: latest workflow run passed dependency installation, TypeScript checks across workspaces, and builds across workspaces.
- Database introspection confirmed RLS is enabled on all 13 business tables and their expected policies are present.
- Interactive end-to-end authentication and email delivery are not yet verified because SMTP and Google OAuth provider configuration are intentionally left untouched.

## Remaining implementation phases

1. Replace the remaining placeholder module screens with complete workflows and validation.
2. Add document/file storage for deliverables and quotation exports.
3. Add audit history, notifications and role-aware workspace settings/invitations.
4. Deploy and monitor the Hono/Bun API service; verify its CORS and Supabase token validation against the live frontend.
5. Add browser-level end-to-end tests for onboarding, CRUD workflows, permissions and failure states.
6. Complete provider configuration and test OTP delivery and Google sign-in after the owner supplies credentials directly in the provider dashboards.
