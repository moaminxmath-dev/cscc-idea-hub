# IdeaHub Test Instructions

This document outlines how to execute the database migrations and SQL test suites against a local PostgreSQL instance.

## Prerequisites
- PostgreSQL 16+ running locally or via Docker (`ideahub-postgres`).

## Running the Tests

1. **Start PostgreSQL Container** (if using Docker):
   ```bash
   docker run --name ideahub-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16-alpine
   ```

2. **Run Setup & Apply Migrations**:
   ```bash
   psql -h localhost -U postgres -f supabase/tests/setup_stub_auth.sql
   for f in supabase/migrations/00*.sql; do psql -h localhost -U postgres -d ideahub_test -f "$f"; done
   ```

3. **Execute Test Suites**:
   - Step 3 RLS Tests:
     ```bash
     psql -h localhost -U postgres -d ideahub_test -f supabase/tests/rls_test.sql
     ```
   - Step 4 Invitation Tests:
     ```bash
     psql -h localhost -U postgres -d ideahub_test -f supabase/tests/invitation_test.sql
     ```
   - Step 5 Idea Management Tests:
     ```bash
     psql -h localhost -U postgres -d ideahub_test -f supabase/tests/ideas_test.sql
     ```
