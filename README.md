# KAAM-SETU AI
### *"Har Hunar Ki Pehchaan. Har Worker Ko Kaam."*
**Tagline:** Your Skills. Your Identity. Your Opportunity.

KAAM-SETU AI is a full-stack digital identity, work portfolio, QR credential, and AI-assisted employment ecosystem built for India’s skilled and semi-skilled workforce.

---

## Core Features Implemented
- **Public Website & SEO Pages**: Home, About, How It Works, Find Workers (filters + Leaflet OpenStreetMap view), Browse Jobs, Fair Labour Price Estimator, Contact, Privacy Policy, Terms & Conditions, and Custom 404.
- **Worker & Customer Authentication**: Role-separated registration, email/password login, forgot password flow, protected routes, and session persistence.
- **AI Voice-Based Onboarding (Marathi, Hindi, English)**: Browser Speech Recognition + Gemini Edge Function extraction (`ai-voice-extract`) with mandatory user review & confirmation before saving.
- **Worker Dashboard & Portfolio System**: Profile completeness bar, unique Worker ID (`KS-XXXXXX`), multi-image + before/after project portfolio, AI Portfolio Assistant (`ai-portfolio-assist`), job application tracker, employment history, and verification submission.
- **QR-Based Digital Identity Card**: Scannable QR code pointing to live `/workers/:workerCode` URLs, downloadable PNG ID card, standalone QR PNG download, and Web Share / copy URL.
- **Customer Dashboard & AI Smart Matching**: Job posting, applicant management (shortlist, hire, confirm completion, leave verified review), and Gemini-powered ethical Smart Matching (`ai-match-workers`) with deterministic rule-based fallback.
- **Trust & Admin Governance Console**: Server-validated admin role checks, document verification approval/rejection queue, content moderation reports, job listing oversight, and audit logs.
- **Multilingual UI**: Full switcher for **English**, **हिंदी**, and **मराठी**.
- **Hackathon Demo Sandbox Mode**: Clearly labeled sample profiles, jobs, and demo sign-in accounts (`demo1234`) when running without live Supabase credentials.

---

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide Icons, `qrcode.react`, `html-to-image`, Leaflet + OpenStreetMap (`react-leaflet`)
- **Backend / Database**: Supabase PostgreSQL (15 tables + RLS + Storage buckets), Supabase Auth, Supabase Edge Functions (Deno)
- **AI**: Google Gemini API (invoked strictly server-side via Supabase Edge Functions, with deterministic fallbacks)
- **Deployment**: Vercel (`vercel.json` SPA rewrites & security headers)

---

## Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Run typecheck and unit tests
npm run lint
npm test

# 4. Start development server
npm run dev
```

---

## Database & Supabase Setup Instructions

1. Create a new project in [Supabase](https://supabase.com/).
2. Run the SQL migrations in order inside the **Supabase SQL Editor** (or via `supabase db push`):
   - `supabase/migrations/001_schema.sql` — Tables, indexes, unique Worker ID sequence, triggers, and `handle_new_user()`
   - `supabase/migrations/002_rls_policies.sql` — Row Level Security policies for all tables + `is_admin()` guard
   - `supabase/migrations/003_storage_buckets.sql` — `avatars`, `portfolios`, and private `verification-docs` buckets with folder-scoped RLS
3. Deploy the Edge Functions using Supabase CLI:
   ```bash
   supabase functions deploy ai-match-workers
   supabase functions deploy ai-portfolio-assist
   supabase functions deploy ai-voice-extract
   supabase functions deploy admin-actions
   ```
4. Set the Gemini API key **server-side only**:
   ```bash
   supabase secrets set GEMINI_API_KEY=your_google_gemini_api_key
   ```
5. In Supabase **Authentication → URL Configuration**:
   - Set **Site URL** to your production Vercel URL (e.g. `https://kaam-setu-ai.vercel.app`)
   - Add Redirect URLs: `http://localhost:5173/**` and `https://your-vercel-domain.vercel.app/**`
6. Create an admin account in Supabase Auth, then elevate its role safely in SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
   ```

---

## Environment Variable Checklist

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Frontend (`.env.local` / Vercel) | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Frontend (`.env.local` / Vercel) | Your Supabase public anon key |
| `VITE_PUBLIC_SITE_URL` | Frontend (Optional) | Canonical base URL embedded in QR codes |
| `GEMINI_API_KEY` | **Server-side only** (Supabase Secret) | Google Gemini API key for Edge Functions |

---

## Vercel Production Deployment

1. Push this repository to GitHub.
2. Import the repository into [Vercel](https://vercel.com/new).
3. Framework preset: **Vite** (`npm run build` → output `dist`).
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
5. `vercel.json` is pre-configured with SPA route rewrites (`/(.*) -> /index.html`) so direct QR links like `/workers/KS-000101` work in production.
