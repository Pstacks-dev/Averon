# Averon authentication setup

The web app includes email/password sign-up, sign-in, sign-out, email confirmation handling, password-reset email and password update after recovery. Supabase owns credentials and session persistence; Averon does not store passwords.

## Configure a Supabase project

1. Create or select an active Supabase project.
2. In the project's Connect/API settings, copy the Project URL and the publishable key (the sb_publishable key).
3. Add these variables to the Vite web app environment (locally in apps/web/.env.local, or in your deployment environment):
   - VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   - VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
4. Restart Vite after changing environment variables.
5. In Authentication → URL Configuration, set the Site URL to your deployed Averon URL and add these Redirect URLs:
   - http://localhost:5173/**
   - Your deployed Averon origin, for example https://your-averon-domain.vercel.app/**
6. In Authentication → Providers → Email, enable email/password sign-in. Keep email confirmation enabled for real users and configure SMTP before launch; the default email sender has restrictive delivery limits.

The app uses the root URL as the email-confirmation and password-recovery return destination. Supabase's client detects the returned auth session and the app exchanges PKCE auth codes when present.

## Important boundaries

- Only the Supabase publishable key belongs in the browser. Never put a service-role or secret key in a VITE_ variable.
- Full name is stored as display metadata only. It is not used for roles or authorization.
- No organization or owner membership is created by sign-up yet. That is the next onboarding slice; do not grant tenant access based on editable user metadata.
- The current dashboard still displays sample metrics. Business records are not connected yet.
- API JWT verification and organization membership checks must be implemented before protected API routes are exposed.

## Local run

Copy the values above into apps/web/.env.local, then run bun install and bun run dev:web from the repository root.


## API token verification

The API exposes GET /api/v1/me. Send the signed-in user's access token as an Authorization: Bearer <access-token> header. The API validates the token by calling Supabase Auth getUser(jwt); it does not trust user-supplied IDs or editable user metadata. The route returns only the verified user ID and email. It is a proof-of-identity endpoint, not an organization authorization check.
