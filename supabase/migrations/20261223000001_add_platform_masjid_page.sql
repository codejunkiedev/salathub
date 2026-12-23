-- ============================================
-- Screens and internal notes on a masjid's platform page
-- ============================================

-- ============================================
-- Screen status
-- ============================================
-- A function rather than a SELECT policy on display_screens: a screen's code
-- signs a display in, and our team has no need to see it.

CREATE FUNCTION get_platform_masjid_screens(p_masjid_id UUID)
RETURNS TABLE (
  id UUID,
  name TEXT,
  orientation TEXT,
  paused_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT s.id, s.name, s.orientation, s.paused_at, s.created_at, h.last_seen_at
  FROM display_screens s
  LEFT JOIN screen_heartbeats h ON h.screen_id = s.id
  WHERE s.masjid_id = p_masjid_id
  ORDER BY s.created_at;
END;
$$;

REVOKE ALL ON FUNCTION get_platform_masjid_screens(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_platform_masjid_screens(UUID) TO authenticated;

-- ============================================
-- Internal notes
-- ============================================
-- Only our team reads these. Added through the function, which records who
-- wrote them; the author can delete their own.

CREATE TABLE masjid_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id UUID NOT NULL REFERENCES masjid_profiles(id) ON DELETE CASCADE,
  note TEXT NOT NULL CHECK (char_length(btrim(note)) BETWEEN 1 AND 2000),
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_masjid_notes_masjid ON masjid_notes (masjid_id, created_at DESC);

ALTER TABLE masjid_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON masjid_notes FROM anon, authenticated;
GRANT SELECT, DELETE ON masjid_notes TO authenticated;

CREATE POLICY "Platform admins can view masjid notes"
  ON masjid_notes FOR SELECT TO authenticated
  USING ((SELECT is_platform_admin()));

CREATE POLICY "Platform admins can delete their own masjid notes"
  ON masjid_notes FOR DELETE TO authenticated
  USING (author_id = (SELECT auth.uid()) AND (SELECT is_platform_admin()));

CREATE FUNCTION add_masjid_note(p_masjid_id UUID, p_note TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  INSERT INTO masjid_notes (masjid_id, note, author_id, author_email)
  VALUES (p_masjid_id, btrim(p_note), auth.uid(), auth.jwt() ->> 'email');
END;
$$;

REVOKE ALL ON FUNCTION add_masjid_note(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION add_masjid_note(UUID, TEXT) TO authenticated;
