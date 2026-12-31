# Averon authentication setup

The web app includes email/password sign-up, sign-in, sign-out, email confirmation handling, password-reset email and password update after recovery. Supabase owns credentials and session persistence; Averon does not store passwords.

## Connected Supabase project

- Project: Averon
- Project reference: `pcraxvrmgmyaszceshbu`
- Project URL: `https://pcraxvrmgmyaszceshbu.supabase.co`
- Region: Mumbai (Asia-Pacific)

The Vercel project is connected to `Pstacks-dev/Averon`. Its frontend environment has `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` configured for Production, Preview and Development. The publishable key is public by design; no service-role key is used by the browser.

## Authentication URL configuration

In Supabase Dashboard → Authentication → URL Configuration, set:

- Site URL: `https://averon-beta.vercel.app`
- Additional Redirect URLs:
  - `http://localhost:5173/**`
  - `https://averon-beta.vercel.app/**`

The app uses the current origin as the email-confirmation and password-recovery return destination. The Supabase client persists sessions, refreshes tokens and detects auth callbacks. The app exchanges PKCE auth codes when present and switches to the password-update screen for recovery events.

In Authentication → Providers → Email, keep email/password sign-in enabled and email confirmation enabled. Supabase's default email sender has restrictive delivery limits; configure a custom SMTP provider before inviting real users at scale.

## Local run

Add these values to `apps/web/.env.local`:

```env
VITE_SUPABASE_URL=https://pcraxvrmgmyaszceshbu.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Then run `bun install` and `bun run dev:web` from the repository root.

## API token verification

The API exposes `GET /api/v1/me`. Send the signed-in user's access token as an `Authorization: Bearer <access-token>` header. The API validates the token by calling Supabase Auth `getUser(jwt)`; it does not trust user-supplied IDs or editable user metadata. The route returns only the verified user ID and email. It is a proof-of-identity endpoint, not an organization authorization check.

## Tenant access

Organization onboarding and membership creation are not yet wired into the signup UI. The database includes organizations, memberships and the business modules with row-level security. A signed-up user does not receive tenant access until the app creates an organization and an owner membership for that user.