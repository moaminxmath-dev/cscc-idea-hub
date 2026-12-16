# IdeaHub — CSCC Tech Department Idea Management Platform

IdeaHub is a community idea-management platform built for club environments. It allows authorized members to propose ideas, discuss them, express support through voting, and incorporates AI-assisted moderation with administrator confirmation.

---

## 1. Prerequisites & Tech Stack
- **Node.js** v20+
- **Docker** & Docker Compose (for local dev and containerized deployment)
- **Supabase** Project (PostgreSQL + Auth)
- **Google AI Studio** API Key (Gemini)

---

## 2. Environment Variables (`.env`)
Copy `.env.example` to `.env` and fill in your values (never commit real secrets):
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GEMINI_API_KEYS=your-gemini-key-1,your-gemini-key-2
GEMINI_MODEL_LIGHT=gemini-3.5-flash-light
GEMINI_MODEL_HEAVY=gemini-4-hydrogen
AI_ASSIST_DAILY_LIMIT=20
INVITATION_EXPIRY_DAYS=7
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## 3. Supabase Dashboard Settings
Configure the following in your Supabase Project Dashboard:
1. **Authentication → Providers**:
   - Enable **Email** (with **Confirm Email** enabled).
   - Enable **Google** (enter Client ID and Client Secret from Google Cloud Console).
2. **Authentication → URL Configuration**:
   - Set Site URL to `http://localhost:3000` (or your production domain).
   - Add Redirect URLs: `http://localhost:3000/auth/callback`.

---

## 4. Database Setup & SQL Run Order
Execute the following migration files **in exact numerical order** in the Supabase SQL Editor:
1. `supabase/migrations/001_extensions_and_enums.sql`
2. `supabase/migrations/002_tables.sql`
3. `supabase/migrations/003_indexes.sql`
4. `supabase/migrations/004_helper_functions_and_triggers.sql`
5. `supabase/migrations/005_rls_policies.sql`
6. `supabase/migrations/006_promote_first_admin.sql` *(Edit placeholder `admin@example.com` to your admin user's email)*
7. `supabase/migrations/007_invitations_enhancements.sql`
8. `supabase/migrations/008_ideas_enhancements.sql`
9. `supabase/migrations/009_rls_ideas.sql`
10. `supabase/migrations/010_votes_comments_enforcement.sql`
11. `supabase/migrations/011_votes_comments_rls.sql`
12. `supabase/migrations/012_notifications_rls.sql`
13. `supabase/migrations/013_notification_triggers.sql`
14. `supabase/migrations/014_fix_idea_insert_trigger.sql`
15. `supabase/migrations/015_fix_comment_update_policy.sql`
16. `supabase/migrations/016_member_delete_comment_rpc.sql`
17. `supabase/migrations/017_fix_comment_author_trigger.sql`
18. `supabase/migrations/018_fix_comment_trigger_security.sql`
19. `supabase/migrations/019_admin_functions.sql`
20. `supabase/migrations/020_admin_rls.sql`
21. `supabase/migrations/021_enforce_idea_status_transitions.sql`
22. `supabase/migrations/022_fix_idea_status_transition.sql`
23. `supabase/migrations/023_moderation_policies.sql`
24. `supabase/migrations/024_ai_assist_limits.sql`
25. `supabase/migrations/025_fix_enforce_idea_rules_for_archive.sql`

---

## 5. First Admin Provisioning
1. Go to Supabase Dashboard → Authentication → Users.
2. Create your admin user (email/password).
3. Open `supabase/migrations/006_promote_first_admin.sql`, replace `admin@example.com` with your admin email, and run it in the SQL Editor.

---

## 6. Google OAuth Setup
1. Create a project in Google Cloud Console.
2. Configure OAuth consent screen.
3. Create OAuth 2.0 Client ID (Web application).
4. Add Authorized redirect URI: `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`.
5. Copy Client ID and Secret into Supabase Dashboard → Authentication → Providers → Google.

---

## 7. Gemini Key & Model Setup
1. Get API keys from Google AI Studio.
2. Set `GEMINI_API_KEYS` in `.env` (comma-separated for key rotation).
3. Set model IDs (`GEMINI_MODEL_LIGHT` and `GEMINI_MODEL_HEAVY`) matching AI Studio availability.

---

## 8. Docker Deployment

### Development (Live Reload)
```bash
docker compose -f docker-compose.dev.yml up
```

### Production (Standalone Container)
Pass public environment variables as build args:
```bash
docker compose build --build-arg NEXT_PUBLIC_SUPABASE_URL=https://... --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=... --build-arg NEXT_PUBLIC_SITE_URL=http://...
docker compose up -d
```
*(Production images contain standalone output and zero dev dependencies).*
