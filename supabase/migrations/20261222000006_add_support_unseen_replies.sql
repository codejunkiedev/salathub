-- ============================================
-- Unseen support replies
-- ============================================
-- Kept per request, not per person: a masjid has one admin, and only admins
-- use support. Requests sent before this start out as seen.

ALTER TABLE support_requests ADD COLUMN masjid_seen_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE FUNCTION mark_support_request_seen(p_request_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF get_user_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only a masjid admin can contact support' USING ERRCODE = '42501';
  END IF;

  -- The last condition keeps repeat calls from waking every open support page.
  UPDATE support_requests SET masjid_seen_at = last_message_at
  WHERE id = p_request_id
    AND masjid_id = get_user_masjid_id()
    AND masjid_seen_at < last_message_at;
END;
$$;

CREATE FUNCTION count_unseen_support_replies()
RETURNS INTEGER
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT count(*)::int
  FROM support_requests r
  JOIN support_replies p ON p.request_id = r.id
  WHERE r.masjid_id = (SELECT get_user_masjid_id())
    AND (SELECT get_user_role()) = 'admin'
    AND p.from_team
    AND p.created_at > r.masjid_seen_at;
$$;

REVOKE ALL ON FUNCTION mark_support_request_seen(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION count_unseen_support_replies() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mark_support_request_seen(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION count_unseen_support_replies() TO authenticated;
