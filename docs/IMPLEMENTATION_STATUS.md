# Averon implementation status

Last updated: 2027-01-02

## Working in the deployed web app

- Email OTP and Google OAuth client flows are implemented. Live provider delivery/credentials still require dashboard configuration and real-account testing.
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
- Workspace ownership can now be explicitly transferred to another active member. The previous owner becomes an admin; the operation is atomic and protected by an organization-scoped transaction lock.
- Membership role changes and removals use the same organization-scoped transaction lock, preventing concurrent owner removals/demotions from racing the last-owner check.
- Invitation email validation was corrected and verified against a normal email address. Browser clients can no longer select the stored invitation token hash; only safe invitation display columns are granted.
- Active workspace members and their email addresses are listed through an authorization-checked RPC.
- Roles are owner, admin and member. Owners can manage admin/member access; admins can invite and remove members but cannot grant admin access or change owner/admin membership; members cannot manage workspace settings or membership.
- Members retain read/create/update access to business records. Deletion of business records is restricted to owners and admins.
- First-owner onboarding remains available through a narrow RLS policy that only permits the authenticated organization creator to add their own active owner membership.
- Invitations are generated as one-time, 7-day links. The token is stored as a SHA-256 hash, acceptance requires a signed-in account whose email exactly matches the invitation, and owners/admins can revoke pending invitations.
- Invitation links are not emailed automatically. The inviter must copy the generated link and send it to the invited person.
- Membership changes, ownership transfer and invitation actions run through narrowly scoped authenticated RPCs with server-side role checks. Anonymous execution is revoked; private helper functions are not exposed to anon/public. No service-role key is used in the browser.
- The settings UI now exposes ownership transfer to owners and hides admin-only-inaccessible member actions from admins.

## Notifications

- Added a private `public.notifications` table with RLS, user-scoped reads and read-state updates.
- Existing-account invitees receive an in-app notification when invited.
- The follow-up creator receives an in-app event when a follow-up is scheduled.
- The dashboard bell now opens a notification center with unread counts, loading/error/empty states and mark-as-read actions.
- Not implemented yet: outbound email notifications, notifications for invitees who do not yet have an account, and scheduled delivery at the follow-up due time. The current follow-up event is a scheduling confirmation, not a due-time reminder.

## API service

- The Hono API is now exported in a Vercel-compatible entrypoint; the local Bun server uses a separate entrypoint.
- API routes include `GET /health`, `GET /ready`, `GET /` and `GET /api/v1/me`.
- `/api/v1/me` validates the bearer token with Supabase Auth `getUser(jwt)`; missing, malformed and invalid tokens are rejected.
- CORS uses an explicit comma-separated origin allowlist from `WEB_ORIGIN`; credentials are not enabled for this bearer-token API.
- Added request IDs and generic error responses that avoid returning internal exception details.
- Created the separate Vercel project `averon-api`, configured the Supabase URL and publishable key as server environment variables, disabled Vercel SSO protection for the public API, and deployed production.
- Production API deployment is READY. Live `/health` returned `status: ok` and `/ready` returned `status: ready`.
- Not yet verified: a successful `/api/v1/me` call using a real signed-in user's token, integration from the frontend, persistent/distributed API rate limiting, and business endpoints beyond identity verification. The current API is an identity/health foundation, not yet the backend for all business CRUD.

## Database and security

- RLS is enabled on `organization_invitations` and `notifications`; existing organization/business tables retain their current RLS policies.
- Organization settings updates are restricted by column-level grants.
- Business-record deletes are limited to active owners/admins; membership writes are limited to secure RPCs except for first-owner onboarding.
- Security-definer RPCs use an empty search path and schema-qualified references. The seven workspace RPCs have caller/role checks, but remain flagged by Supabase's linter because authenticated users can execute security-definer functions. Review and consider moving privileged routines out of the exposed schema.
- Supabase security checks still report leaked-password protection disabled. This is an outstanding Auth dashboard setting.
- Organization isolation needs adversarial multi-account testing; RLS presence alone is not proof that all cross-tenant paths are safe. The current SQL regression checks validate catalog-level grants, RLS enablement and invitation validation, but do not replace two-account authorization tests.
- Rate limiting, backup/restore, alerting/error monitoring and incident response have not been fully configured or verified.

## Automated validation

- GitHub Actions run [#55](https://github.com/Pstacks-dev/Averon/actions/runs/53283158590) passed for the latest application commit: dependency installation, workspace TypeScript checks, API tests and workspace production builds.
- API tests cover health, readiness, missing/malformed bearer tokens and CORS allowlist behavior. They do not replace valid-token integration tests or browser-level end-to-end tests.
- The notifications migration `20270102101309_notifications_in_app` was applied to the Averon Supabase project. Live introspection confirmed RLS is enabled and the two authenticated policies are present.
- The Vercel frontend production deployment and the separate `averon-api` production deployment are both READY.
- Live API checks confirmed `/health` and `/ready`; no real OTP email, Google OAuth, multi-account invitation, role escalation or full business workflow browser test has been completed.

## Remaining production blockers

1. Configure a production SMTP sender and verify OTP delivery; configure Google OAuth client credentials and test the callback with real accounts.
2. Review the six exposed security-definer RPC warnings and run adversarial multi-tenant/RLS tests with at least two independent accounts.
3. Add due-time reminder scheduling and outbound email delivery; add notifications for users who register after an invitation is created.
4. Implement persistent rate limiting for API routes and appropriate Auth provider rate limits/CAPTCHA as needed.
5. Configure and test database backups, point-in-time recovery/restore, application error monitoring and alerting.
6. Add browser E2E tests for auth, onboarding, invitation acceptance, role changes, permissions and CRUD failure states.
7. Expand the Hono API beyond health/identity endpoints if the product architecture requires it to own business operations; currently business CRUD is performed directly through Supabase client + RLS.
8. Complete file storage/exports and audit history.

Do not mark Averon production-ready until these blockers have been addressed and verified.