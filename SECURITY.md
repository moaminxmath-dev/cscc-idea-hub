# IdeaHub Security Architecture & Review (Step 12)

## 1. Security Enforcement & Boundaries
- **Authentication**: Managed securely by Supabase Auth (email/password, Google OAuth, password recovery).
- **Authorization & RLS**: Every table in PostgreSQL has Row Level Security (RLS) enabled. Default deny; explicit allow policies for visitors, members, and admins.
- **Server-Side Validation**: All server actions and RPC functions re-verify authentication (`auth.uid()`) and authorization (role, account status) independently of UI controls.
- **Protected Secrets**: `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEYS` reside exclusively in server-only modules (`src/lib/supabase/admin.ts`, `src/modules/ai-moderation/gemini.ts`) and never reach the browser client bundle.
- **AI Moderation & Assistance**: AI operates strictly under administrator-confirmation mode. AI output is treated as untrusted input and validated via strict JSON schema.

## 2. Tested Security Controls
- **RLS & Access Control**: Members cannot read admin-only data (moderation tables, audit log), change their own role/status, or access other members' private votes/notifications.
- **Suspension**: Suspended users are blocked at both the database level (RLS `is_active_user()` checks) and application level (middleware/proxy + immediate Supabase Auth ban).
- **Vote Restrictions**: Members cannot vote on their own ideas, on non-approved/archived ideas, or multiple times.
- **Comment Controls**: Members can edit/soft-delete only their own comments. System columns (`author_id`, `created_at`, etc.) are protected. Undelete is blocked.
- **Admin Actions**: All admin operations (moderation, featuring, suspension, restoration, comment removal) require active admin privileges, execute via secure RPC functions, and record an immutable `audit_log` entry.

## 3. Scope & Limitations (Not Tested)
- Distributed key-value rate limiter state across multiple instances (in-memory rate limiter used for v1 single-instance).
- Third-party OAuth provider edge cases (Google Cloud Auth configuration).
- Advanced automated penetration testing / fuzzing.
- **Double edit concurrency & Double vote upsert concurrency**: Not verified by automated test suite (concurrency.test.js currently encounters test environment mock/RLS context issues). Verified instead via manual transactional locking inspection (FOR UPDATE row locking in rchive_and_replace_idea RPC and UNIQUE (user_id, idea_id) constraint + ON CONFLICT upsert in otes).

## 4. Final Migration Run Order (Exact Sequence)
Run these versioned migration files in order in the Supabase SQL editor:
1. `001_extensions_and_enums.sql`
2. `002_tables.sql`
3. `003_indexes.sql`
4. `004_helper_functions_and_triggers.sql`
5. `005_rls_policies.sql`
6. `006_promote_first_admin.sql` (edit email placeholder)
7. `007_invitations_enhancements.sql`
8. `008_ideas_enhancements.sql`
9. `009_rls_ideas.sql`
10. `010_votes_comments_enforcement.sql`
11. `011_votes_comments_rls.sql`
12. `012_notifications_rls.sql`
13. `013_notification_triggers.sql`
14. `014_fix_idea_insert_trigger.sql` (Fix migration)
15. `015_fix_comment_update_policy.sql` (Fix migration)
16. `016_member_delete_comment_rpc.sql`
17. `017_fix_comment_author_trigger.sql` (Fix migration)
18. `018_fix_comment_trigger_security.sql` (Fix migration)
19. `019_admin_functions.sql`
20. `020_admin_rls.sql`
21. `021_enforce_idea_status_transitions.sql`
22. `022_fix_idea_status_transition.sql` (Fix migration)
23. `023_moderation_policies.sql`
24. `024_ai_assist_limits.sql`
25. `025_fix_enforce_idea_rules_for_archive.sql` (Fix migration)

---

## 5. 30-Minute Manual Smoke-Test Checklist
1. **Admin Login**: Sign in with admin account. Verify access to `/admin` dashboard and statistics.
2. **Invitation Creation**: Go to `/admin/invitations`, generate a new invitation link with an optional email.
3. **Member Registration**: Open the invite link in an incognito window, register a new account (`/register?invite=...`). Complete profile (`/register/complete`).
4. **Idea Submission**: Submit a new idea (`/ideas/new`). Verify it enters `pending` status.
5. **AI Moderation Inspection**: As admin, view `/admin/ideas`. Verify AI recommendation and explanation are displayed.
6. **Idea Approval**: Approve the idea. Verify status changes to `approved` and appears on public feed (`/`).
7. **Voting & Commenting**: As a member, view the idea (`/ideas/[id]`). Cast an upvote (verify score updates) and post a comment.
8. **Account Suspension**: As admin, go to `/admin/members`, suspend the member account with a reason.
9. **Suspension Block Check**: Try accessing member features or voting as the suspended user — verify suspension notice and blocking.
10. **Comment Moderation & Audit Log**: As admin, remove the comment on an idea (`/ideas/[id]`). Verify it is removed and recorded in `/admin/audit`.

