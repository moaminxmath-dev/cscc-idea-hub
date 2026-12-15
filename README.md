# IdeaHub — CSCC Tech Department

Community idea-management platform built with Next.js, TypeScript, Tailwind CSS, Supabase, and Google AI Studio (Gemini).

## Getting Started

### Prerequisites
- Node.js 20+
- Docker & Docker Compose (optional, for containerized deployment)
- A Supabase project

### Environment Setup
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```
*Note: `SUPABASE_SERVICE_ROLE_KEY` is server-only and must never be exposed to the browser.*

## Supabase Dashboard Setup & Google OAuth

1. **Authentication & Email Confirmation**:
   - Go to Supabase Dashboard → Authentication → Providers / Email.
   - **Email confirmation must be enabled** so that verified email status is enforced during invitation redemption.
   - Enable **Google**.
   - Enter your Google OAuth Client ID and Client Secret (obtained from Google Cloud Console).
   - Set Redirect URL to: `https://<your-project-ref>.supabase.co/auth/v1/callback` (or `http://localhost:3000/auth/callback` for local).
2. **Site URL**:
   - Go to Authentication → URL Configuration.
   - Set Site URL to your application URL (e.g., `http://localhost:3000`).
   - Add Redirect URLs: `http://localhost:3000/auth/callback` and production equivalents.

## Rate Limiter Limitation
The built-in rate limiter uses an in-memory Map (`src/lib/rate-limit.ts`) and works correctly only on a single instance. In a multi-instance deployment (e.g., Docker Swarm, Kubernetes, Vercel), replace it with a Redis-backed rate limiter.

## Database Migrations

Migration SQL files in `/supabase/migrations/` (run in order):
1. `001_extensions_and_enums.sql`
2. `002_tables.sql`
3. `003_indexes.sql`
4. `004_helper_functions_and_triggers.sql`
5. `005_rls_policies.sql`
6. `006_promote_first_admin.sql` (edit email and run to promote admin)
7. `007_invitations_enhancements.sql`



