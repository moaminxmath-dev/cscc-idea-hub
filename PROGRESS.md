# IdeaHub Progress Tracker

## Steps Done
- [x] **Step 1: Project Setup & Foundation**
  - Initialized Next.js (App Router, TypeScript, Tailwind CSS v4).
  - Created module-based folder structure (`src/modules/*`).
  - Configured environment variables (`.env` and `.env.example`) with `GEMINI_MODEL_LIGHT=gemini-3.5-flash-light` and `GEMINI_MODEL_HEAVY=gemini-4-hydrogen`.
  - Set up placeholder home page and verified build, lint, and dev server.

- [x] **Step 2: Docker setup, `.env.example`, and SQL files (001-003)**
  - Created multi-stage `Dockerfile` (base, dev, builder, prod standalone).
  - Created `docker-compose.yml` (production setup).
  - Created `docker-compose.dev.yml` (development setup with hot reload).
  - Created migration `001_extensions_and_enums.sql` (`pgcrypto`, safe enums).
  - Created migration `002_tables.sql` (11 tables, RLS enabled, smallint vote check).
  - Created migration `003_indexes.sql` (case-insensitive username index, partial unique active policy index, FK and performance indexes).

- [x] **Step 3: Authentication & Authorization**
  - Installed `@supabase/ssr` and created browser, server, and server-only service-role admin clients.
  - Implemented `middleware.ts` for session refresh, route protection, and open-redirect validation.
  - Built auth pages: `/login` (email/password + Google OAuth), `/auth/callback`, `/suspended`, `/forgot-password`, `/reset-password`.
  - Created database migrations:
    - `004_helper_functions_and_triggers.sql` (`updated_at` trigger, role/status self-change protection trigger).
    - `005_rls_policies.sql` (comprehensive RLS policies for all tables, vote restrictions, public scores view, suspended user checks).
    - `006_promote_first_admin.sql` (commented upsert for `admin@example.com`).
  - Created `supabase/tests/rls_test.sql` for RLS validation.
  - Updated `README.md` with Supabase dashboard settings and Google OAuth instructions.

## Decisions Made
- Used Next.js with App Router and TypeScript.
- Configured Tailwind CSS v4.
- Implemented modular monolith structure matching Section 11.3.
- Enforced vote values via smallint check (`-1`, `1`) and case-insensitive username index.
- No auto-profile creation on signup; profiles created upon invitation redemption in Step 4.

## Next Step
- [x] **Step 4: Invitations and membership**
  - Created rate limiter module (`src/lib/rate-limit.ts`).
  - Added migration `007_invitations_enhancements.sql` (`revoked_at` column, `redeem_invitation` secure SQL function with row locking, email verification check, and conflict rollback).
  - Created server actions (`src/modules/invitations/actions.ts`) for token generation, hashing, creation, validation, redemption, and revocation.
  - Built `/admin/invitations` management page and registration flow (`/register`, `/register/complete`).
  - Created unit tests for invitation tokens (`src/modules/invitations/__tests__/token.test.ts`) and SQL test stubs (`supabase/tests/invitation_test.sql`).
  - Updated `README.md` with Supabase email confirmation note and rate limiter limitation.

## Next Step
- [ ] **Step 5: Idea management: submit, categories, edit (new-version logic), soft delete, public feed, details**




