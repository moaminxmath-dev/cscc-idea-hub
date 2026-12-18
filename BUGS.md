# Bug Tracking

| ID | Priority | Title | Status | Root cause | Fix commit | Regression test | Migration | Owner verification steps |
|---|---|---|---|---|---|---|---|---|
| BUG-01 | P0 | Approve and reject crash | fixed (awaiting owner verification) | moderate_idea had review_status text assignment without enum cast and unmatched recommendation comparison | 026_fix_moderate_idea_type_mismatch.sql | test moderate_idea RPC | 026_fix_moderate_idea_type_mismatch.sql | Admin approve/reject pending idea |
| BUG-02 | P0 | Member can't vote on another member's approved idea | fixed (awaiting owner verification) | PostgreSQL RLS upsert (`INSERT ... ON CONFLICT DO UPDATE`) conflict evaluation behavior with separate INSERT and UPDATE policies caused RLS violations. Fixed by moving voting to a secure SECURITY DEFINER RPC function (`vote_idea`, `withdraw_vote`) called via voter session client | 028_vote_rpc_functions.sql | supabase/tests/votes_comments_test.sql | 028_vote_rpc_functions.sql | Vote as member on other's approved idea, change and withdraw |
| BUG-03 | P0 | Invitation registration pipeline broken | open | Multiple sub-issues (profile creation, email confirm, redirect) | pending | pending | TBD | Full invite flow end-to-end |
| BUG-04 | P0 | Authors get 404 on own non-public ideas | open | RLS/select policy blocks authors from viewing own non-approved ideas | pending | pending | pending | Author opens/rejects/edits own ideas |
| BUG-05 | P1 | Notifications never appear | open | Undetermined | pending | pending | pending | Admin action triggers author notification |
| BUG-06 | P1 | AI evaluation reliability | open | Floating promise, missing needs_review rows | pending | pending | pending | Submit idea, AI fails, check row exists |
| BUG-07 | P1 | Concurrency tests fail | open | Test infrastructure or real RLS issue | pending | pending | none | Run concurrency test suite |
| BUG-08 | P1 | Settings and AI usage | open | headers() not awaited, usage not recorded | pending | pending | pending | Save settings, AI assist |
| BUG-09 | P1 | Admin navigation and UI text | open | Missing Policies/Invitations cards, stale text | pending | pending | none | View admin dashboard |
| BUG-10 | P1 | Seeds missing | open | Categories and default policy not seeded | pending | pending | new migration | Fresh install has categories |
| BUG-11 | P1 | Gemini model IDs | open | Wrong model ID gemini-3.5-flash-light vs gemini-3.5-flash-lite | pending | pending | none | AI evaluation works |
| BUG-12 | P1 | Lint errors | open | any type at page.tsx:153, setState in effect | pending | pending | none | Lint passes |
| BUG-13 | P1 | Redesign regressions | open | Dropped logic from redesigned pages | pending | pending | none | All pages functional |
