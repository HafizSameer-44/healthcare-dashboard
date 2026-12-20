# ClaimPilot

AI-assisted revenue cycle dashboard for clinics and billing companies. Landing page, signup/login, and a full dashboard: Command Center, Eligibility, Prior Authorization, Denial Appeals, Staff Review Queue, Audit Log and Settings.

**Everything here uses fake sample data. Never enter real patient information.**
The three "agents" are rule-based simulations, so no paid AI API key is needed.

## Run it (works with no setup)

```bash
npm install
npm run dev
```

With no environment variables the app runs in **Demo Mode**: accounts and data are saved in your browser only.

## Turn on the free Supabase database and login

1. Create a free project at https://supabase.com.
2. SQL Editor > New query > paste `supabase/schema.sql` > Run.
3. Project Settings > API: copy the **Project URL** and the **anon public key**.
4. (Optional, for quick testing) Authentication > Providers > Email > turn off "Confirm email".
5. Add the two values:
   - Locally: copy `.env.example` to `.env` and fill them in.
   - On Vercel: Project Settings > Environment Variables > add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then redeploy.

The anon key is safe to expose. Row Level Security in `schema.sql` keeps each user's data private and makes the audit log append-only.

## Deploy free on Vercel

1. Push this repo to GitHub.
2. Go to https://vercel.com > Add New Project > import the repo.
3. Framework preset: Vite. Click Deploy. Every push to GitHub redeploys automatically.
4. Share the live link anywhere, including WhatsApp.

## Keyboard shortcut

`Ctrl + K` (or `Cmd + K`) opens the command palette.

## Going to production later

The demo agents can be replaced with a real pipeline (document parsing, LLM with page citations, EDI 270/271/835 and FHIR integrations) deployed inside the client's private cloud. That step needs a real HIPAA security and compliance review.
