-- ============================================================================
-- 023_moderation_policies.sql
-- Moderation policies table with versioning and active policy management
-- ============================================================================

CREATE TABLE IF NOT EXISTS moderation_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version INT NOT NULL UNIQUE,
    policy_text TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    activated_at TIMESTAMPTZ
);

-- Ensure only one active policy at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_policy
    ON moderation_policies (is_active)
    WHERE is_active = TRUE;

-- Enable RLS
ALTER TABLE moderation_policies ENABLE ROW LEVEL SECURITY;

-- Admins can manage policies
DROP POLICY IF EXISTS "Admins can manage moderation policies" ON moderation_policies;
CREATE POLICY "Admins can manage moderation policies" ON moderation_policies
    FOR ALL TO authenticated
    USING (EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'
    ));

-- Public can view active policy (for transparency)
DROP POLICY IF EXISTS "Public can view active moderation policy" ON moderation_policies;
CREATE POLICY "Public can view active moderation policy" ON moderation_policies
    FOR SELECT TO authenticated, anon
    USING (is_active = TRUE);

-- Seed default CSCC moderation policy safely if an admin profile exists
DO $$
DECLARE
    v_admin_id UUID;
BEGIN
    SELECT id INTO v_admin_id FROM profiles WHERE role = 'admin' ORDER BY created_at LIMIT 1;
    IF v_admin_id IS NOT NULL THEN
        INSERT INTO moderation_policies (version, policy_text, is_active, created_by, activated_at)
        VALUES (
            1,
            'CSCC Tech Club Idea Moderation Policy v1

SCOPE: This policy governs moderation of all ideas submitted to the CSCC IdeaHub platform.

ACCEPTABLE CONTENT:
- Ideas related to CSCC club activities: events, workshops, training, projects, competitions, community/social activities, resources/equipment, or other club-relevant topics.
- Constructive proposals with clear title and description.
- Respectful, on-topic content that adds value to the club community.

UNACCEPTABLE CONTENT:
- Irrelevant submissions (personal requests, off-topic rants, spam).
- Disrespectful, harassing, hateful, or offensive language.
- Proposals violating laws, club rules, or university policies.
- Commercial promotion, fundraising, or solicitation without club approval.
- Duplicate or near-duplicate ideas already in the system.

DECISION FRAMEWORK:
- APPROVE: Content is relevant, respectful, and within scope.
- REJECT: Content violates policy (irrelevant, disrespectful, prohibited).
- NEEDS_REVIEW: Ambiguous, borderline, or requires human judgment.

All decisions must include a clear explanation.',
            TRUE,
            v_admin_id,
            NOW()
        ) ON CONFLICT (version) DO NOTHING;
    END IF;
END $$;
