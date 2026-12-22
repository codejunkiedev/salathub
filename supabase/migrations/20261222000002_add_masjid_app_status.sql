-- ============================================
-- What is on or off for a masjid (PB-147)
-- ============================================
-- One read for the console and the platform admin, so both always agree with
-- the app: in_app, the plan and the switches come from what the app itself
-- uses. Moderators can call it; they can't read billing directly.

CREATE FUNCTION get_masjid_app_status(p_masjid_id UUID DEFAULT NULL)
RETURNS TABLE (
  masjid_id UUID,
  in_app BOOLEAN,
  listed BOOLEAN,
  has_location BOOLEAN,
  status TEXT,
  grace_until TIMESTAMPTZ,
  grace_ended BOOLEAN,
  suspended BOOLEAN,
  suspension_reason TEXT,
  plan TEXT,
  features TEXT[],
  screens INTEGER,
  paused_screens INTEGER,
  screen_limit INTEGER,
  follow_qr_screens INTEGER,
  notify_announcements BOOLEAN,
  notify_events BOOLEAN,
  notify_posts BOOLEAN
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_id UUID := coalesce(p_masjid_id, get_user_masjid_id());
BEGIN
  IF v_id IS NULL
     OR (v_id IS DISTINCT FROM get_user_masjid_id() AND NOT is_platform_admin()) THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.in_app,
    p.listed,
    p.latitude IS NOT NULL AND p.longitude IS NOT NULL,
    v.status,
    CASE WHEN v.grace_until > now() THEN v.grace_until END,
    CASE
      WHEN v.status = 'verified' OR v.grace_until > now() THEN false
      WHEN v.grace_until IS NOT NULL THEN true
      -- Before the history existed, only a masjid that had grace was ever warned.
      ELSE coalesce(
        (SELECT e.action = 'grace_ended'
         FROM masjid_verification_events e
         WHERE e.masjid_id = p.id
           AND e.action IN ('grace_given', 'grace_ended', 'verified', 'verification_removed')
         ORDER BY e.created_at DESC
         LIMIT 1),
        v.grace_warned_at IS NOT NULL
      )
    END,
    v.suspended_at IS NOT NULL,
    v.suspension_reason,
    r.plan,
    r.features,
    s.total,
    s.paused,
    masjid_screen_limit(p.id),
    s.follow_qr,
    n.announcements,
    n.events,
    n.posts
  FROM masjid_profiles p
  JOIN masjid_verifications v ON v.masjid_id = p.id
  CROSS JOIN LATERAL masjid_plan_rules(p.id) r
  CROSS JOIN LATERAL content_notification_switches(p.id) n
  CROSS JOIN LATERAL (
    SELECT
      count(*)::INTEGER AS total,
      (count(*) FILTER (WHERE d.paused_at IS NOT NULL))::INTEGER AS paused,
      (count(*) FILTER (WHERE d.paused_at IS NULL AND d.show_follow_qr))::INTEGER AS follow_qr
    FROM display_screens d
    WHERE d.masjid_id = p.id
  ) s
  WHERE p.id = v_id;
END;
$$;

REVOKE ALL ON FUNCTION get_masjid_app_status(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_masjid_app_status(UUID) TO authenticated;
