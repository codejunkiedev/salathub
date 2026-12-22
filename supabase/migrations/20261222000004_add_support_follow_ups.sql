-- ============================================
-- Two-way support requests
-- ============================================
-- A masjid's admins can reply to their own requests and mark them solved.

ALTER TABLE support_requests ADD COLUMN last_message_at TIMESTAMPTZ NOT NULL DEFAULT now();

UPDATE support_requests r
SET last_message_at = GREATEST(
  r.created_at,
  (SELECT max(p.created_at) FROM support_replies p WHERE p.request_id = r.id)
);

DROP INDEX idx_support_requests_masjid;
DROP INDEX idx_support_requests_status;
CREATE INDEX idx_support_requests_masjid ON support_requests (masjid_id, last_message_at DESC);
CREATE INDEX idx_support_requests_status ON support_requests (status, last_message_at DESC);

-- Every reply so far came from our team.
ALTER TABLE support_replies
  ADD COLUMN from_team BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN created_by_email TEXT,
  ADD COLUMN screenshot_path TEXT UNIQUE;
ALTER TABLE support_replies ALTER COLUMN from_team DROP DEFAULT;

CREATE OR REPLACE FUNCTION reply_to_support_request(p_request_id UUID, p_message TEXT)
RETURNS support_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_request support_requests;
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  UPDATE support_requests SET status = 'answered', last_message_at = now()
  WHERE id = p_request_id
  RETURNING * INTO v_request;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support request not found' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO support_replies (request_id, message, created_by, from_team)
  VALUES (p_request_id, btrim(p_message), auth.uid(), true);
  RETURN v_request;
END;
$$;

-- Reopens the request, even a closed one.
CREATE FUNCTION follow_up_support_request(
  p_request_id UUID,
  p_message TEXT,
  p_screenshot_path TEXT DEFAULT NULL
)
RETURNS support_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_request support_requests;
BEGIN
  IF get_user_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only a masjid admin can contact support' USING ERRCODE = '42501';
  END IF;

  UPDATE support_requests SET status = 'open', last_message_at = now()
  WHERE id = p_request_id AND masjid_id = get_user_masjid_id()
  RETURNING * INTO v_request;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support request not found' USING ERRCODE = 'P0002';
  END IF;

  IF split_part(p_screenshot_path, '/', 1) <> v_request.masjid_id::text THEN
    RAISE EXCEPTION 'Screenshot is not in the masjid''s folder' USING ERRCODE = '42501';
  END IF;

  INSERT INTO support_replies
    (request_id, message, screenshot_path, created_by, created_by_email, from_team)
  VALUES (
    p_request_id, btrim(p_message), p_screenshot_path,
    auth.uid(), auth.jwt() ->> 'email', false
  );
  RETURN v_request;
END;
$$;

CREATE FUNCTION close_support_request(p_request_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF get_user_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only a masjid admin can contact support' USING ERRCODE = '42501';
  END IF;

  UPDATE support_requests SET status = 'closed'
  WHERE id = p_request_id AND masjid_id = get_user_masjid_id();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support request not found' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION follow_up_support_request(UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION close_support_request(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION follow_up_support_request(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION close_support_request(UUID) TO authenticated;

DROP POLICY "Admins can delete unsent support screenshots" ON storage.objects;
CREATE POLICY "Admins can delete unsent support screenshots"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'support-screenshots'
    AND (storage.foldername(name))[1] = public.get_user_masjid_id()::text
    AND public.get_user_role() = 'admin'
    AND NOT EXISTS (
      SELECT 1 FROM public.support_requests r WHERE r.screenshot_path = name
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.support_replies p WHERE p.screenshot_path = name
    )
  );
