# IdeaHub Progress Tracker

## Steps Done
- [x] **Step 1: Project Setup & Foundation**
- [x] **Step 2: Docker setup, .env.example, and SQL files (001-003)**
- [x] **Step 3: Authentication & Authorization (migrated middleware to proxy.ts)** + RLS test suite (passed)
- [x] **Step 4: Invitations and membership management** + Invitation test suite (passed)
- [x] **Step 5: Idea management (submit, categories, edit with new-version logic, soft delete, public feed, details)** + Idea test suite (passed)
- [x] **Step 6: Voting and comments** + Votes & comments test suite (passed: self-vote blocked, vote on pending blocked, upsert/change vote, comment length check 1-1000, edited_at trigger, self-delete allowed, undelete blocked, admin removal via RPC audit logged)

## Decisions Made
- Used Next.js with App Router and TypeScript.
- Configured Tailwind CSS v4 and modular monolith architecture.
- Enforced vote values via smallint check (-1, 1) and case-insensitive username index.
- No auto-profile creation on signup; profiles created upon invitation redemption.
- Approved idea edits create a new pending version and archive the old version in an atomic transaction (rchive_and_replace_idea).
- Implemented robust upsert-based voting (ON CONFLICT (user_id, idea_id)) and comment length constraints (1–1000) with triggers protecting system columns and blocking undelete.
- Verified RLS and security rules against local PostgreSQL container test instance.

## Next Step
- [ ] **Step 7: Profiles, settings, in-app notifications**

