# IdeaHub Progress Tracker

## Steps Done
- [x] **Step 1: Project Setup & Foundation**
- [x] **Step 2: Docker setup, .env.example, and SQL files (001-003)**
- [x] **Step 3: Authentication & Authorization (migrated middleware to proxy.ts)** + RLS test suite (passed)
- [x] **Step 4: Invitations and membership management** + Invitation test suite (passed)
- [x] **Step 5: Idea management (submit, categories, edit with new-version logic, soft delete, public feed, details)** + Idea test suite (passed)
- [x] **Step 6: Voting and comments** + Votes & comments test suite (passed)
- [x] **Step 7: Profiles, settings, in-app notifications** + Step 7 test suite (passed)
- [x] **Step 8: Administrative dashboard (moderation queue, members, suspension/restoration with Supabase Auth ban sync, featured ideas, audit log, basic statistics)** + Step 8 admin test suite (passed)

## Decisions Made
- Used Next.js with App Router and TypeScript.
- Configured Tailwind CSS v4 and modular monolith architecture.
- Enforced vote values via smallint check (-1, 1) and case-insensitive username index.
- No auto-profile creation on signup; profiles created upon invitation redemption.
- Approved idea edits create a new pending version and archive the old version in an atomic transaction (`archive_and_replace_idea`).
- Implemented robust upsert-based voting (`ON CONFLICT (user_id, idea_id)`) and comment length constraints (1–1000) with triggers protecting system columns and blocking undelete.
- Implemented secure profile updates (display name 2–50 chars) and in-app notifications with automated triggers preventing self-notifications.
- Implemented administrative dashboard with secure server-side verification, SECURITY DEFINER moderation/suspension RPCs, audit logging, and Supabase Auth session ban synchronization (`updateUserById`).
- Verified all security rules, RLS policies, and business logic against local PostgreSQL container test instance across all 10 automated test suites (all passed successfully).

## Next Step
- [ ] **Step 9: AI moderation and policy management: Gemini service with key rotation, policy versioning, recommendations, admin confirmation, simulation**
