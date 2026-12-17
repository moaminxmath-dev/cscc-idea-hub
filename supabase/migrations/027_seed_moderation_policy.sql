-- ============================================================================
-- 027_seed_moderation_policy.sql
-- Seed default active moderation policy if none exists
-- ============================================================================

DO $$
DECLARE
    v_admin_id UUID;
    v_policy_count INT;
BEGIN
    SELECT COUNT(*) INTO v_policy_count FROM moderation_policies;
    IF v_policy_count = 0 THEN
        -- Find an admin profile, or any profile if no admin exists yet
        SELECT id INTO v_admin_id FROM profiles WHERE role = 'admin' ORDER BY created_at LIMIT 1;
        IF v_admin_id IS NULL THEN
            SELECT id INTO v_admin_id FROM profiles ORDER BY created_at LIMIT 1;
        END IF;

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
    END IF;
END $$;
