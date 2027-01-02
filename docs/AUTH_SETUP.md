# Averon authentication setup

Averon uses two authentication methods:

- Email one-time password (OTP): users receive a six-digit code and verify it in the app.
- Google OAuth: users authenticate with Google and return to the current Averon origin.

Supabase owns credentials and session persistence; Averon does not store passwords.

## Connected Supabase project

- Project: Averon
- Project reference: `pcraxvrmgmyaszceshbu`
- Project URL: `https://pcraxvrmgmyaszceshbu.supabase.co`

The Vercel frontend uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The publishable key is public by design; never put a service-role or secret key in browser code.

## Enable production email OTP

In Supabase Dashboard → Authentication → Providers → Email:

1. Keep the Email provider enabled.
2. In Authentication → Email Templates, ensure the OTP template displays `{{ .Token }}` rather than relying on a confirmation URL.
3. Configure a production SMTP provider under Authentication → SMTP Settings. Verify the sender domain and sender address with that provider before enabling real users.
4. Keep OTP expiry and Auth rate limits appropriately restrictive; configure CAPTCHA if the project is exposed to automated abuse.
5. Enable leaked-password protection in Authentication → Security / Password Settings. Supabase currently reports this setting as disabled for Averon.

The app calls `signInWithOtp` and then `verifyOtp({ email, token, type: "email" })`. `shouldCreateUser: true` allows the same flow to register new users and sign in existing users.

## Enable Google OAuth

Google OAuth requires credentials from a Google Cloud project:

1. Create or select a Google Cloud project and configure its OAuth consent screen.
2. Create an OAuth client ID with application type **Web application**.
3. Add this authorized redirect URI exactly:
   `https://pcraxvrmgmyaszceshbu.supabase.co/auth/v1/callback`
4. In Supabase Dashboard → Authentication → Providers → Google, enable Google and enter the Google Client ID and Client Secret.
5. Save the provider configuration and test the OAuth callback using a real Google account.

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

The production Hono API is deployed at `https://averon-api.vercel.app`.

- `GET /health` reports process health.
- `GET /ready` reports whether Supabase connection configuration is present.
- `GET /api/v1/me` requires `Authorization: Bearer <access-token>` and validates the token through Supabase Auth `getUser(jwt)`.

The API uses the Supabase publishable key server-side for Auth verification. No service-role key is required for this endpoint.

## Workspace onboarding

The first authenticated user can create a workspace and receive the initial owner membership. Organization membership and business records are protected by Supabase row-level security. The workspace invitation flow accepts a one-time token only when the signed-in account email matches the invited email.
