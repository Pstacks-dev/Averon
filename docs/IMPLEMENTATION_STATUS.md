# Averon implementation status

Last updated: 2027-01-02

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

## Workspace settings, invitations and roles

- Workspace settings screen supports name, currency and timezone updates. Database grants limit updates to those columns; only active owners/admins can save them.
- Active workspace members and their email addresses are listed through an authorization-checked RPC.
- Roles are owner, admin and member. Owners can manage admin/member access; admins can invite and remove members but cannot grant admin access or change owner/admin membership; members cannot manage workspace settings or membership.
- Members retain read/create/update access to business records. Deletion of business records is restricted to owners and admins.
- First-owner onboarding remains available through a narrow RLS policy that only permits the authenticated organization creator to add their own active owner membership.
- Invitations are generated as one-time, 7-day links. The token is stored as a SHA-256 hash, acceptance requires a signed-in account whose email exactly matches the invitation, and owners/admins can revoke pending invitations.
- Invitation links are not emailed automatically. The inviter must copy the generated link and send it to the invited person.
- Membership changes and invitation actions run through narrowly scoped authenticated RPCs with server-side role checks. No service-role key is used in the browser.

## Database and security

- RLS is enabled on the new `organization_invitations` table and remains enabled on all existing organization/business tables.
- Organization settings updates are restricted by column-level grants.
- Business-record deletes are limited to active owners/admins; membership writes are limited to secure RPCs except for first-owner onboarding.
- Security-definer RPCs use an empty search path and schema-qualified references. They validate the caller's active membership, role, invitation token and invitee email before privileged writes.
- Supabase security checks still report the existing leaked-password-protection warning. The linter also flags authenticated-callable security-definer RPCs; these are intentional privileged endpoints with explicit caller/role checks, but should continue to receive security review.

## Automated validation

- GitHub Actions run for commit `20d04b09cd37b0016ef2e7a90772fe39c6e90cd2`: dependency installation, workspace TypeScript checks and workspace builds all passed.
- Supabase migrations for workspace settings, invitations, role enforcement, onboarding policy hardening, member listing and column-level grants were applied successfully to the Averon project.
- Live database introspection confirmed the invitation table, RLS policies, authenticated-only RPC execute grants and owner/admin delete-policy coverage.
- Vercel production deployment for the latest workspace-member UI commit (20d04b09cd37b0016ef2e7a90772fe39c6e90cd2) is READY. The later documentation-only commit triggered a separate production deployment that was still building at the time of this update.
- No interactive multi-account invitation acceptance or member-role end-to-end test has been run yet; the live project currently has no workspace membership rows to exercise those paths.

## Remaining implementation phases

1. Add document/file storage for deliverables and quotation exports.
2. Add audit history and notifications.
3. Deploy and monitor the Hono/Bun API service; verify its CORS and Supabase token validation against the live frontend.
4. Add browser-level end-to-end tests for onboarding, invitation acceptance, role changes, CRUD workflows and failure states.
5. Complete provider configuration and test OTP delivery and Google sign-in after the owner configures the providers directly in their dashboards.
