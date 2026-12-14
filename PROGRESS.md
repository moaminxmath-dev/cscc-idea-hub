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

## Decisions Made
- Used Next.js with App Router and TypeScript.
- Configured Tailwind CSS v4.
- Implemented modular monolith structure matching Section 11.3.
- Enforced vote values via smallint check (`-1`, `1`) and case-insensitive username index.

## Next Step
- [ ] **Step 3: Authentication and authorization: Supabase Auth, Google OAuth, sessions, role and status checks, RLS policies, admin-promotion SQL**


