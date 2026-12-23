-- ============================================
-- Saved replies for our team's support inbox
-- ============================================
-- Shared by the whole team: any platform admin can add, change or delete one.

CREATE TABLE support_saved_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 80),
  message TEXT NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE support_saved_replies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON support_saved_replies FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON support_saved_replies TO authenticated;

CREATE POLICY "Platform admins can manage saved replies"
  ON support_saved_replies FOR ALL TO authenticated
  USING ((SELECT is_platform_admin()))
  WITH CHECK ((SELECT is_platform_admin()));
