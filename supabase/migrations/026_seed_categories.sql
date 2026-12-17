-- ============================================================================
-- 026_seed_categories.sql
-- Seed default category list
-- ============================================================================

INSERT INTO categories (name, sort_order, is_active) VALUES
  ('Events', 1, true),
  ('Workshops & Training', 2, true),
  ('Projects', 3, true),
  ('Competitions', 4, true),
  ('Community & Social', 5, true),
  ('Resources & Equipment', 6, true),
  ('Other', 7, true)
ON CONFLICT (name) DO NOTHING;
