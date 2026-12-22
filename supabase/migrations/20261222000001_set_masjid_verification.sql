-- ============================================
-- Set any masjid's verification status (PB-146)
-- ============================================
-- Platform admins can verify, reject, un-verify or give grace to a masjid
-- whatever its current status, with or without documents. Every change is
-- logged with who made it and an optional note.

-- ============================================
-- History
-- ============================================
-- reason is what the masjid's admins see; note stays with our team. actor_id is
-- NULL for a grace period that ran out.

CREATE TABLE masjid_verification_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id UUID NOT NULL REFERENCES masjid_profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN (
    'submitted', 'verified', 'verification_removed', 'rejected',
    'grace_given', 'grace_ended', 'suspended', 'restored'
  )),
  grace_until TIMESTAMPTZ,
  reason TEXT,
  note TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_masjid_verification_events_masjid
  ON masjid_verification_events (masjid_id, created_at DESC);

ALTER TABLE masjid_verification_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON masjid_verification_events FROM anon, authenticated;
GRANT SELECT ON masjid_verification_events TO authenticated;

CREATE POLICY "Platform admins can view verification events"
  ON masjid_verification_events FOR SELECT TO authenticated
  USING ((SELECT is_platform_admin()));

-- What the current rows still tell us about earlier changes.
INSERT INTO masjid_verification_events (masjid_id, action, reason, actor_id, actor_email, created_at)
SELECT v.masjid_id, e.action, e.reason, e.actor_id, u.email, e.created_at
FROM masjid_verifications v
CROSS JOIN LATERAL (VALUES
  ('submitted', NULL, NULL::UUID, v.submitted_at),
  (CASE v.status WHEN 'verified' THEN 'verified' WHEN 'rejected' THEN 'rejected' END,
    v.rejection_reason, v.decided_by, v.decided_at),
  ('suspended', v.suspension_reason, v.suspended_by, v.suspended_at)
) AS e(action, reason, actor_id, created_at)
LEFT JOIN auth.users u ON u.id = e.actor_id
WHERE e.action IS NOT NULL AND e.created_at IS NOT NULL;

-- ============================================
-- Setting the status
-- ============================================
-- verify and grace put the masjid in the app, so they also lift a suspension.
-- reject and remove leave a suspension in place. reject leaves a running grace
-- period alone; remove ends it.

DROP FUNCTION decide_masjid_verification(UUID, BOOLEAN, TEXT);

CREATE FUNCTION set_masjid_verification(
  p_masjid_id UUID,
  p_action TEXT,
  p_reason TEXT DEFAULT NULL,
  p_grace_until TIMESTAMPTZ DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS masjid_verifications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row masjid_verifications;
  v_reason TEXT := nullif(btrim(p_reason), '');
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_row FROM masjid_verifications WHERE masjid_id = p_masjid_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Masjid not found' USING ERRCODE = 'P0002';
  END IF;

  CASE p_action
    WHEN 'verify' THEN
      IF v_row.status = 'verified' AND v_row.suspended_at IS NULL THEN
        RAISE EXCEPTION 'This masjid is already verified' USING ERRCODE = '55000';
      END IF;
      UPDATE masjid_verifications
      SET status = 'verified',
          rejection_reason = NULL,
          decided_at = now(),
          decided_by = auth.uid(),
          grace_until = NULL,
          suspended_at = NULL,
          suspension_reason = NULL,
          suspended_by = NULL,
          updated_at = now()
      WHERE masjid_id = p_masjid_id
      RETURNING * INTO v_row;

    WHEN 'reject' THEN
      IF v_reason IS NULL THEN
        RAISE EXCEPTION 'A rejection needs a reason' USING ERRCODE = '22023';
      END IF;
      UPDATE masjid_verifications
      SET status = 'rejected',
          rejection_reason = v_reason,
          decided_at = now(),
          decided_by = auth.uid(),
          updated_at = now()
      WHERE masjid_id = p_masjid_id
      RETURNING * INTO v_row;

    WHEN 'remove' THEN
      IF v_row.status = 'not_submitted' AND v_row.grace_until IS NULL THEN
        RAISE EXCEPTION 'This masjid has no verification to remove' USING ERRCODE = '55000';
      END IF;
      UPDATE masjid_verifications
      SET status = 'not_submitted',
          rejection_reason = NULL,
          decided_at = now(),
          decided_by = auth.uid(),
          grace_until = NULL,
          updated_at = now()
      WHERE masjid_id = p_masjid_id
      RETURNING * INTO v_row;

    WHEN 'grace' THEN
      IF p_grace_until IS NULL OR p_grace_until <= now() THEN
        RAISE EXCEPTION 'Pick a date in the future' USING ERRCODE = '22023';
      END IF;
      UPDATE masjid_verifications
      SET status = CASE WHEN status = 'verified' THEN 'not_submitted' ELSE status END,
          grace_until = p_grace_until,
          grace_warned_at = NULL,
          suspended_at = NULL,
          suspension_reason = NULL,
          suspended_by = NULL,
          updated_at = now()
      WHERE masjid_id = p_masjid_id
      RETURNING * INTO v_row;

    ELSE
      RAISE EXCEPTION 'Unknown action' USING ERRCODE = '22023';
  END CASE;

  INSERT INTO masjid_verification_events
    (masjid_id, action, grace_until, reason, note, actor_id, actor_email)
  VALUES (
    p_masjid_id,
    CASE p_action
      WHEN 'verify' THEN 'verified'
      WHEN 'reject' THEN 'rejected'
      WHEN 'remove' THEN 'verification_removed'
      WHEN 'grace' THEN 'grace_given'
    END,
    CASE WHEN p_action = 'grace' THEN p_grace_until END,
    CASE WHEN p_action = 'reject' THEN v_reason END,
    nullif(btrim(p_note), ''),
    auth.uid(),
    auth.jwt() ->> 'email'
  );

  RETURN v_row;
END;
$$;

DROP FUNCTION set_masjid_suspension(UUID, BOOLEAN, TEXT);

CREATE FUNCTION set_masjid_suspension(
  p_masjid_id UUID,
  p_suspended BOOLEAN,
  p_reason TEXT DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS masjid_verifications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row masjid_verifications;
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  UPDATE masjid_verifications
  SET suspended_at = CASE WHEN p_suspended THEN coalesce(suspended_at, now()) END,
      suspension_reason = CASE WHEN p_suspended THEN nullif(btrim(p_reason), '') END,
      suspended_by = CASE WHEN p_suspended THEN auth.uid() END,
      updated_at = now()
  WHERE masjid_id = p_masjid_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Masjid not found' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO masjid_verification_events
    (masjid_id, action, reason, note, actor_id, actor_email)
  VALUES (
    p_masjid_id,
    CASE WHEN p_suspended THEN 'suspended' ELSE 'restored' END,
    v_row.suspension_reason,
    nullif(btrim(p_note), ''),
    auth.uid(),
    auth.jwt() ->> 'email'
  );

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION set_masjid_verification(UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION set_masjid_suspension(UUID, BOOLEAN, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_masjid_verification(UUID, TEXT, TEXT, TIMESTAMPTZ, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION set_masjid_suspension(UUID, BOOLEAN, TEXT, TEXT) TO authenticated;

-- ============================================
-- Changes made outside the platform admin
-- ============================================

CREATE OR REPLACE FUNCTION submit_masjid_verification()
RETURNS masjid_verifications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_masjid_id UUID := get_user_masjid_id();
  v_row masjid_verifications;
BEGIN
  IF v_masjid_id IS NULL OR get_user_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM verification_documents WHERE masjid_id = v_masjid_id AND kind = 'existence'
  ) OR NOT EXISTS (
    SELECT 1 FROM verification_documents WHERE masjid_id = v_masjid_id AND kind = 'photo'
  ) THEN
    RAISE EXCEPTION 'Upload proof the masjid exists and a photo of the masjid'
      USING ERRCODE = '22023';
  END IF;

  UPDATE masjid_verifications
  SET status = 'pending',
      submitted_at = now(),
      rejection_reason = NULL,
      updated_at = now()
  WHERE masjid_id = v_masjid_id AND status IN ('not_submitted', 'rejected')
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Already submitted' USING ERRCODE = '55000';
  END IF;

  INSERT INTO masjid_verification_events (masjid_id, action, actor_id, actor_email)
  VALUES (v_masjid_id, 'submitted', auth.uid(), auth.jwt() ->> 'email');

  RETURN v_row;
END;
$$;

-- Same name, so this replaces the existing job.
SELECT cron.schedule(
  'expire-verification-grace',
  '0 * * * *',
  $$
  WITH ended AS (
    UPDATE masjid_verifications
    SET grace_until = NULL, updated_at = now()
    WHERE grace_until <= now()
    RETURNING masjid_id
  )
  INSERT INTO masjid_verification_events (masjid_id, action)
  SELECT masjid_id, 'grace_ended' FROM ended;
  $$
);

-- Removing a verification is a decision too, so its documents are also deleted
-- after 90 days.
CREATE OR REPLACE FUNCTION list_purgeable_verification_documents(p_limit INTEGER DEFAULT 100)
RETURNS TABLE (id UUID, storage_path TEXT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT d.id, d.storage_path
  FROM verification_documents d
  JOIN masjid_verifications v ON v.masjid_id = d.masjid_id
  WHERE v.status <> 'pending'
    AND v.decided_at < now() - INTERVAL '90 days'
    AND d.created_at <= v.decided_at
  ORDER BY d.created_at
  LIMIT least(greatest(coalesce(p_limit, 100), 1), 500);
$$;
