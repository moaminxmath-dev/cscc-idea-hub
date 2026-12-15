# IdeaHub Progress Tracker

## Steps Done
- [x] **Step 1: Project Setup & Foundation**
- [x] **Step 2: Docker setup, .env.example, and SQL files (001-003)**
- [x] **Step 3: Authentication & Authorization (migrated middleware to proxy.ts)** + RLS test suite (passed 2/2)
- [x] **Step 4: Invitations and membership management** + Invitation test suite (passed 2/2)
- [x] **Step 5: Idea management (submit, categories, edit with new-version logic, soft delete, public feed, details)** + Idea test suite (passed 1/1)

## Decisions Made
- Used Next.js with App Router and TypeScript.
- Configured Tailwind CSS v4 and modular monolith architecture.
- Enforced vote values via smallint check (-1, 1) and case-insensitive username index.
- No auto-profile creation on signup; profiles created upon invitation redemption.
- Approved idea edits create a new pending version and archive the old version in an atomic transaction (rchive_and_replace_idea).
- Verified RLS and security rules against local PostgreSQL container test instance.

## Next Step
- [ ] **Step 6: Voting and comments**

