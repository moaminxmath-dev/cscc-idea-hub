# IdeaHub Test Instructions

This document outlines how to execute the database migrations, unit tests, concurrency tests, and SQL test suites.

## Prerequisites
- PostgreSQL 16+ running locally or via Docker (`ideahub-postgres`).
- Node.js & npm installed.

---

## Automated Test Runner (Windows PowerShell)

To run the complete test suite (lint, build, unit/concurrency tests, database migrations, and all SQL test suites with strict `ON_ERROR_STOP=1` error checking):

```powershell
powershell -ExecutionPolicy Bypass -File supabase/tests/run_all_tests.ps1
```

---

## Manual Execution Instructions

1. **Start PostgreSQL Container** (if using Docker):
   ```bash
   docker run --name ideahub-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16-alpine
   ```

2. **Run Setup & Apply Migrations** (with strict error halting):
   ```bash
   docker exec ideahub-postgres psql -U postgres -c "DROP DATABASE IF EXISTS ideahub_test; CREATE DATABASE ideahub_test;"
   Get-Content supabase/tests/setup_stub_auth.sql | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
   for f in supabase/migrations/00*.sql supabase/migrations/01*.sql; do
       Get-Content "$f" | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
   done
   ```

3. **Execute SQL Test Suites**:
   - Step 3 RLS Tests:
     ```bash
     Get-Content supabase/tests/rls_test.sql | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
     ```
   - Step 4 Invitation Tests:
     ```bash
     Get-Content supabase/tests/invitation_test.sql | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
     ```
   - Step 5 Idea Management Tests:
     ```bash
     Get-Content supabase/tests/ideas_test.sql | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
     ```
   - Step 6 Votes & Comments Tests:
     ```bash
     Get-Content supabase/tests/votes_comments_test.sql | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
     ```

4. **Execute Vitest Unit & Concurrency Tests**:
   ```bash
   npx vitest run
   ```

---

## Votes Upsert / UPDATE / DELETE Policy Coverage

The atomic upsert `INSERT ... ON CONFLICT (user_id, idea_id) DO UPDATE SET vote_value = EXCLUDED.vote_value`
is covered by BOTH the INSERT and UPDATE RLS policies:
- **INSERT policy** (`WITH CHECK`): validates the new vote row (active user, approved idea, not own idea, vote_value ±1)
- **UPDATE policy** (`WITH CHECK`): evaluated when conflict triggers `DO UPDATE`; re-validates same conditions
- **DELETE policy** (`USING`): allows withdrawal only if user is active, idea is approved, and not deleted

Thus a vote cannot be inserted, changed, or withdrawn on a non-approved/archived/deleted idea, even if it was originally cast when the idea was approved.
