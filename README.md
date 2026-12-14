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

1. **Authentication Providers**:
   - Go to Supabase Dashboard → Authentication → Providers.
   - Enable **Google**.
   - Enter your Google OAuth Client ID and Client Secret (obtained from Google Cloud Console).
   - Set Redirect URL to: `https://<your-project-ref>.supabase.co/auth/v1/callback` (or `http://localhost:3000/auth/callback` for local).
2. **Site URL**:
   - Go to Authentication → URL Configuration.
   - Set Site URL to your application URL (e.g., `http://localhost:3000`).
   - Add Redirect URLs: `http://localhost:3000/auth/callback` and production equivalents.

## Running with Docker

### Development (Hot Reload)
```bash
docker compose -f docker-compose.dev.yml up
```

### Production (Standalone Build)
Pass your public environment variables as build args:
```bash
docker compose build --build-arg NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
                     --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key \
                     --build-arg NEXT_PUBLIC_SITE_URL=http://localhost:3000
docker compose up
```

## Database Migrations

Migration SQL files in `/supabase/migrations/` (run in order):
1. `001_extensions_and_enums.sql`
2. `002_tables.sql`
3. `003_indexes.sql`
4. `004_helper_functions_and_triggers.sql`
5. `005_rls_policies.sql`
6. `006_promote_first_admin.sql` (edit email and run to promote admin)


