# Averon authentication setup

Averon uses two authentication methods:

- Email one-time password (OTP): users receive a six-digit code and verify it in the app. No password or magic-link redirect is used.
- Google OAuth: users authenticate with Google and return to the current Averon origin.

Supabase owns credentials and session persistence; Averon does not store passwords.

## Connected Supabase project

- Project: Averon
- Project reference: `pcraxvrmgmyaszceshbu`
- Project URL: `https://pcraxvrmgmyaszceshbu.supabase.co`

The Vercel frontend uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The publishable key is public by design; never put a service-role or secret key in browser code.

## Enable email OTP

In Supabase Dashboard → Authentication → Providers → Email:

1. Keep the Email provider enabled.
2. OTP sign-in uses Supabase's email OTP flow. In Authentication → Email Templates, set the **Magic Link** (or applicable OTP) template body to display the code using `{{ .Token }}`, rather than relying on `{{ .ConfirmationURL }}`.
3. Keep the OTP expiry and rate limits at appropriate values.

The app calls `signInWithOtp` and then `verifyOtp({ email, token, type: "email" })`. `shouldCreateUser: true` allows the same flow to register new users and sign in existing users.

## Enable Google OAuth

Google OAuth requires credentials from a Google Cloud project:

1. In Google Cloud Console, create or select a project and configure the OAuth consent screen.
2. Create an OAuth client ID with application type **Web application**.
3. Add this authorized redirect URI exactly:
   `https://pcraxvrmgmyaszceshbu.supabase.co/auth/v1/callback`
4. In Supabase Dashboard → Authentication → Providers → Google, enable Google and enter the Google Client ID and Client Secret.
5. Save the provider configuration.

Keep the Client Secret in Supabase only. Do not add it to Vercel frontend environment variables or commit it to Git.

## URL configuration

In Supabase Dashboard → Authentication → URL Configuration:

- Site URL: `https://averon-beta.vercel.app`
- Additional Redirect URLs:
  - `http://localhost:5173/**`
  - `https://averon-beta.vercel.app/**`

The Google OAuth flow returns to the current origin. The Supabase client persists sessions, refreshes tokens and detects auth callbacks. The app exchanges PKCE auth codes when present.

## Local run

Add these values to `apps/web/.env.local`:

```env
VITE_SUPABASE_URL=https://pcraxvrmgmyaszceshbu.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Then run `bun install` and `bun run dev:web` from the repository root.

## API token verification

The API exposes `GET /api/v1/me`. Send the signed-in user's access token as an `Authorization: Bearer <access-token>` header. The API validates the token through Supabase Auth `getUser(jwt)`; it does not trust user-supplied IDs or editable user metadata.

## Tenant access

Organization onboarding and membership creation are not yet wired into the signup UI. The database includes organizations, memberships and business modules with row-level security. A signed-up user does not receive tenant access until the app creates an organization and an owner membership for that user.
