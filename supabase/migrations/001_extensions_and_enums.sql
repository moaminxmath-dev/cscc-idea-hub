-- ============================================================================
-- Migration: 001_extensions_and_enums.sql
-- Description: Enable required extensions and define core PostgreSQL enums
-- Safe to re-run: Yes (uses IF NOT EXISTS / DO blocks)
-- ============================================================================

-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- user_role enum
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('member', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- account_status enum
DO $$ BEGIN
    CREATE TYPE account_status AS ENUM ('active', 'suspended');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- idea_status enum
DO $$ BEGIN
    CREATE TYPE idea_status AS ENUM ('pending', 'approved', 'rejected', 'archived');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- moderation_recommendation enum
DO $$ BEGIN
    CREATE TYPE moderation_recommendation AS ENUM ('approve', 'reject', 'needs_review');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- review_status enum
DO $$ BEGIN
    CREATE TYPE review_status AS ENUM ('awaiting_admin', 'confirmed', 'overridden');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- action_type enum (for account actions)
DO $$ BEGIN
    CREATE TYPE action_type AS ENUM ('suspend', 'restore');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
