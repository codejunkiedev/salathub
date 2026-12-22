-- ============================================
-- Support requests from masjids (PB-144)
-- ============================================
-- A masjid's admins write to our team from the console and see the replies
-- there. Written only through the functions below; the `support` Edge Function
-- calls them as the signed-in user and sends the emails.

CREATE TABLE support_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id UUID NOT NULL REFERENCES masjid_profiles(id) ON DELETE CASCADE,
  topic TEXT NOT NULL CHECK (topic IN ('question', 'problem', 'billing', 'suggestion')),
  message TEXT NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 4000),
  screenshot_path TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT support_requests_screenshot_in_masjid_folder
    CHECK (screenshot_path IS NULL OR split_part(screenshot_path, '/', 1) = masjid_id::text)
);

CREATE INDEX idx_support_requests_masjid ON support_requests (masjid_id, created_at DESC);
CREATE INDEX idx_support_requests_status ON support_requests (status, created_at DESC);

CREATE TABLE support_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 4000),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_replies_request ON support_replies (request_id, created_at);

ALTER TABLE support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_replies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON support_requests, support_replies FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON support_requests, support_replies FROM authenticated;

CREATE POLICY "Admins and platform admins can view support requests"
  ON support_requests FOR SELECT TO authenticated
  USING (
    (
      masjid_id = (SELECT get_user_masjid_id())
      AND (SELECT get_user_role()) = 'admin'
    )
    OR (SELECT is_platform_admin())
  );

-- The subquery is itself limited by the policy above.
CREATE POLICY "Replies are visible with their request"
  ON support_replies FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM support_requests r WHERE r.id = request_id));

CREATE OR REPLACE FUNCTION create_support_request(
  p_topic TEXT,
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

  INSERT INTO support_requests
    (masjid_id, topic, message, screenshot_path, created_by, created_by_email)
  VALUES (
    get_user_masjid_id(), p_topic, btrim(p_message), p_screenshot_path,
    auth.uid(), auth.jwt() ->> 'email'
  )
  RETURNING * INTO v_request;
  RETURN v_request;
END;
$$;

CREATE OR REPLACE FUNCTION reply_to_support_request(p_request_id UUID, p_message TEXT)
RETURNS support_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_request support_requests;
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  UPDATE support_requests SET status = 'answered' WHERE id = p_request_id
  RETURNING * INTO v_request;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support request not found' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO support_replies (request_id, message, created_by)
  VALUES (p_request_id, btrim(p_message), auth.uid());
  RETURN v_request;
END;
$$;

CREATE OR REPLACE FUNCTION set_support_request_status(p_request_id UUID, p_status TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  UPDATE support_requests SET status = p_status WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support request not found' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION create_support_request(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION reply_to_support_request(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION set_support_request_status(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_support_request(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION reply_to_support_request(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION set_support_request_status(UUID, TEXT) TO authenticated;

-- ============================================
-- Private bucket for screenshots
-- ============================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'support-screenshots',
  'support-screenshots',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);

CREATE POLICY "Admins and platform admins can read support screenshots"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'support-screenshots'
    AND (
      (
        (storage.foldername(name))[1] = public.get_user_masjid_id()::text
        AND public.get_user_role() = 'admin'
      )
      OR (SELECT public.is_platform_admin())
    )
  );

CREATE POLICY "Admins can upload support screenshots"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'support-screenshots'
    AND (storage.foldername(name))[1] = public.get_user_masjid_id()::text
    AND public.get_user_role() = 'admin'
  );

-- Lets the console remove a screenshot whose request failed to send.
CREATE POLICY "Admins can delete unsent support screenshots"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'support-screenshots'
    AND (storage.foldername(name))[1] = public.get_user_masjid_id()::text
    AND public.get_user_role() = 'admin'
    AND NOT EXISTS (
      SELECT 1 FROM public.support_requests r WHERE r.screenshot_path = name
    )
  );
