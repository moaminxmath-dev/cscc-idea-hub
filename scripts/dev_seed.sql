-- ============================================================================
-- Dev Seed Script (Outside migrations folder)
-- Populates ideas, comments, and votes in various statuses for rich UI preview
-- ============================================================================

DO $$
DECLARE
    v_author_id UUID;
    v_member_id UUID;
    v_cat_id UUID;
    v_idea1 UUID;
    v_idea2 UUID;
    v_idea3 UUID;
    v_idea4 UUID;
BEGIN
    -- Get or create test profiles if they exist
    SELECT id INTO v_author_id FROM profiles LIMIT 1;
    IF v_author_id IS NULL THEN
        RETURN;
    END IF;

    SELECT id INTO v_cat_id FROM categories WHERE is_active = TRUE LIMIT 1;
    IF v_cat_id IS NULL THEN
        RETURN;
    END IF;

    -- Insert Approved Idea
    INSERT INTO ideas (title, description, category_id, author_id, status, is_featured)
    VALUES ('CSCC Online Merchandise Store 🛍️', 'Create an online store to sell club hoodies, t-shirts, and stickers to fund future hackathons and coding workshops.', v_cat_id, v_author_id, 'approved', TRUE)
    RETURNING id INTO v_idea1;

    -- Insert Pending Idea
    INSERT INTO ideas (title, description, category_id, author_id, status)
    VALUES ('AI-Powered Code Review Bot for Student PRs 🤖', 'Build a custom GitHub bot utilizing Gemini AI to give instant constructive feedback on student pull requests.', v_cat_id, v_author_id, 'pending')
    RETURNING id INTO v_idea2;

    -- Insert Rejected Idea
    INSERT INTO ideas (title, description, category_id, author_id, status)
    VALUES ('Free Energy Generator in Room 402 ⚡', 'Connect permanent magnets to produce infinite clean electricity for all CS labs.', v_cat_id, v_author_id, 'rejected')
    RETURNING id INTO v_idea3;

    -- Insert Archived Idea
    INSERT INTO ideas (title, description, category_id, author_id, status, deleted_at)
    VALUES ('Old Hackathon Idea (Superseded)', 'Older version of hackathon planning.', v_cat_id, v_author_id, 'archived', NOW())
    RETURNING id INTO v_idea4;

    -- Add Comments to Approved Idea
    IF v_idea1 IS NOT NULL THEN
        INSERT INTO comments (idea_id, author_id, content)
        VALUES 
            (v_idea1, v_author_id, 'This is an amazing idea! Count me in for ordering a hoodie.'),
            (v_idea1, v_author_id, 'We should coordinate with the student council for logistics.');
    END IF;

END $$;
