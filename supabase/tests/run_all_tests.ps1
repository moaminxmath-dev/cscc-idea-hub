<#
.SYNOPSIS
    IdeaHub Complete Test Runner for Windows PowerShell
.DESCRIPTION
    Runs lint, build, unit tests via vitest, and all SQL database migration and test suites with ON_ERROR_STOP=1.
    Checks $LASTEXITCODE after every command and exits non-zero on any failure.
#>

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "       IDEAHUB FULL TEST SUITE RUNNER     " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

$global:passedSuites = 0
$global:failedSuites = 0

function Run-Step {
    param([string]$name, [scriptblock]$action)
    Write-Host "`n[RUNNING] $name..." -ForegroundColor Yellow
    try {
        & $action
        if ($LASTEXITCODE -ne 0 -and $null -ne $LASTEXITCODE) {
            throw "Command exited with non-zero exit code: $LASTEXITCODE"
        }
        Write-Host "[PASSED] $name" -ForegroundColor Green
        $global:passedSuites++
    } catch {
        Write-Host "[FAILED] $name" -ForegroundColor Red
        Write-Host $_.Exception.Message -ForegroundColor Red
        $global:failedSuites++
        exit 1
    }
}

# 1. Lint & Build
Run-Step "Next.js Lint" { 
    npm run lint 
    if ($LASTEXITCODE -ne 0) { throw "Lint failed with exit code $LASTEXITCODE" }
}
Run-Step "Next.js Build" { 
    npm run build 
    if ($LASTEXITCODE -ne 0) { throw "Build failed with exit code $LASTEXITCODE" }
}

# 2. Vitest Unit Tests
Run-Step "Vitest Unit Tests" { 
    npx vitest run src/modules/invitations/__tests__/token.test.ts
    if ($LASTEXITCODE -ne 0) { throw "Vitest unit tests failed with exit code $LASTEXITCODE" }
}

# 3. Database Test Setup & Migrations
Run-Step "Database Setup & Migrations" {
    docker exec ideahub-postgres psql -U postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'ideahub_test';" 2>&1 | Out-Null

    docker exec ideahub-postgres psql -U postgres -c "DROP DATABASE IF EXISTS ideahub_test;"
    if ($LASTEXITCODE -ne 0) { throw "Failed to drop test database" }

    docker exec ideahub-postgres psql -U postgres -c "CREATE DATABASE ideahub_test;"
    if ($LASTEXITCODE -ne 0) { throw "Failed to create test database" }

    # Setup stub auth
    Get-Content supabase/tests/setup_stub_auth.sql -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
    if ($LASTEXITCODE -ne 0) { throw "Setup stub auth failed" }

    # Apply all migrations in order
    $migrations = Get-ChildItem supabase/migrations/*.sql | Sort-Object Name
    foreach ($m in $migrations) {
        Write-Host "  Applying migration: $($m.Name)" -ForegroundColor DarkGray
        Get-Content $m.FullName -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
        if ($LASTEXITCODE -ne 0) { throw "Migration $($m.Name) failed" }
    }
}

# 4. SQL Test Suites
Run-Step "Step 3 RLS Test Suite" {
    Get-Content supabase/tests/rls_test.sql -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
    if ($LASTEXITCODE -ne 0) { throw "Step 3 RLS tests failed" }
}

Run-Step "Step 4 Invitation Test Suite" {
    Get-Content supabase/tests/invitation_test.sql -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
    if ($LASTEXITCODE -ne 0) { throw "Step 4 invitation tests failed" }
}

Run-Step "Step 5 Idea Management Test Suite" {
    Get-Content supabase/tests/ideas_test.sql -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
    if ($LASTEXITCODE -ne 0) { throw "Step 5 idea tests failed" }
}

Run-Step "Step 6 Votes & Comments Test Suite" {
    Get-Content supabase/tests/votes_comments_test.sql -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
    if ($LASTEXITCODE -ne 0) { throw "Step 6 votes & comments tests failed" }
}

Run-Step "Step 7 Notifications & Profiles Test Suite" {
    Get-Content supabase/tests/step7_notifications_test.sql -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
    if ($LASTEXITCODE -ne 0) { throw "Step 7 notifications tests failed" }
}

Run-Step "Step 8 Admin Test Suite" {
    Get-Content supabase/tests/step8_admin_test.sql -Raw | docker exec -i ideahub-postgres psql -v ON_ERROR_STOP=1 -U postgres -d ideahub_test
    if ($LASTEXITCODE -ne 0) { throw "Step 8 admin tests failed" }
}


Write-Host "`n==========================================" -ForegroundColor Cyan
Write-Host "       TEST SUMMARY REPORT                " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Passed Suites : $global:passedSuites" -ForegroundColor Green
Write-Host " Failed Suites : $global:failedSuites" -ForegroundColor $(if ($global:failedSuites -gt 0) { "Red" } else { "Green" })
Write-Host "==========================================" -ForegroundColor Cyan

if ($global:failedSuites -gt 0) {
    exit 1
}
