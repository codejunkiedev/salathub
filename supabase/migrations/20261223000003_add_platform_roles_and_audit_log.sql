-- ============================================
-- Platform team roles and audit log
-- ============================================
-- Two roles for our team. 'admin' can do everything. 'support' answers support
-- requests, writes notes and sees a masjid's status, but makes no decisions and
-- sees no uploaded proof or tax certificates.
--
-- is_platform_admin() keeps meaning full access, so everything guarded by it
-- stays closed to support unless this file opens it with is_platform_member().

-- ============================================
-- Roles
-- ============================================

ALTER TABLE platform_admins
  ADD COLUMN role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'support')),
  ADD COLUMN added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
-- Everyone so far has full access. From here on the role has to be given.
ALTER TABLE platform_admins ALTER COLUMN role DROP DEFAULT;

CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid() AND role = 'admin');
$$;

-- Anyone on our team, whatever their role.
CREATE FUNCTION is_platform_member()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid());
$$;

-- The caller's role, or NULL when they aren't on our team.
CREATE FUNCTION get_platform_role()
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM platform_admins WHERE user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION is_platform_member() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION get_platform_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_platform_member() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_platform_role() TO authenticated, service_role;

-- ============================================
-- What support can read
-- ============================================

ALTER POLICY "Platform admins can view all masjid profiles" ON masjid_profiles
  USING ((SELECT is_platform_member()));
ALTER POLICY "Platform admins can view all verifications" ON masjid_verifications
  USING ((SELECT is_platform_member()));
ALTER POLICY "Platform admins can view verification events" ON masjid_verification_events
  USING ((SELECT is_platform_member()));
ALTER POLICY "Platform admins can view all billing" ON masjid_billing
  USING ((SELECT is_platform_member()));
ALTER POLICY "Platform admins can view billing grants" ON masjid_billing_grants
  USING ((SELECT is_platform_member()));
ALTER POLICY "Platform admins can view reports" ON masjid_reports
  USING ((SELECT is_platform_member()));

ALTER POLICY "Admins and platform admins can view support requests" ON support_requests
  USING (
    (
      masjid_id = (SELECT get_user_masjid_id())
      AND (SELECT get_user_role()) = 'admin'
    )
    OR (SELECT is_platform_member())
  );
ALTER POLICY "Admins and platform admins can read support screenshots" ON storage.objects
  USING (
    bucket_id = 'support-screenshots'
    AND (
      (
        (storage.foldername(name))[1] = public.get_user_masjid_id()::text
        AND public.get_user_role() = 'admin'
      )
      OR (SELECT public.is_platform_member())
    )
  );

ALTER POLICY "Platform admins can view masjid notes" ON masjid_notes
  USING ((SELECT is_platform_member()));
ALTER POLICY "Platform admins can delete their own masjid notes" ON masjid_notes
  USING (author_id = (SELECT auth.uid()) AND (SELECT is_platform_member()));
ALTER POLICY "Platform admins can manage saved replies" ON support_saved_replies
  USING ((SELECT is_platform_member()))
  WITH CHECK ((SELECT is_platform_member()));

-- ============================================
-- Audit log
-- ============================================
-- What our team did, written by the database with the change itself, so an
-- action can't succeed without its entry. No client can write, change or delete
-- entries. The email and masjid name are copied so they outlive the account and
-- the masjid. Messages and notes themselves are not copied.

CREATE TABLE platform_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL
    CHECK (category IN ('verification', 'billing', 'reports', 'support', 'team')),
  action TEXT NOT NULL,
  masjid_id UUID REFERENCES masjid_profiles(id) ON DELETE SET NULL,
  masjid_name TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_platform_audit_log_created ON platform_audit_log (created_at DESC, id DESC);
CREATE INDEX idx_platform_audit_log_category
  ON platform_audit_log (category, created_at DESC, id DESC);
CREATE INDEX idx_platform_audit_log_masjid ON platform_audit_log (masjid_id);
CREATE INDEX idx_platform_audit_log_actor ON platform_audit_log (actor_id);

ALTER TABLE platform_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON platform_audit_log FROM anon, authenticated;
GRANT SELECT ON platform_audit_log TO authenticated;

CREATE POLICY "Platform admins can view the audit log"
  ON platform_audit_log FOR SELECT TO authenticated
  USING ((SELECT is_platform_admin()));

-- Only called by the functions and triggers below.
CREATE FUNCTION log_platform_action(
  p_category TEXT,
  p_action TEXT,
  p_masjid_id UUID DEFAULT NULL,
  p_details JSONB DEFAULT '{}',
  p_actor_id UUID DEFAULT auth.uid()
)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO platform_audit_log
    (category, action, masjid_id, masjid_name, actor_id, actor_email, details)
  VALUES (
    p_category, p_action, p_masjid_id,
    (SELECT name FROM masjid_profiles WHERE id = p_masjid_id),
    p_actor_id,
    (SELECT email FROM auth.users WHERE id = p_actor_id),
    jsonb_strip_nulls(p_details)
  );
$$;

REVOKE ALL ON FUNCTION log_platform_action(TEXT, TEXT, UUID, JSONB, UUID)
  FROM PUBLIC, anon, authenticated;

-- A masjid submitting, and a grace period running out, aren't our team's doing.
CREATE FUNCTION audit_verification_event()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('verification', NEW.action, NEW.masjid_id,
    jsonb_build_object('reason', NEW.reason, 'note', NEW.note, 'until', NEW.grace_until),
    NEW.actor_id);
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_event AFTER INSERT ON masjid_verification_events
  FOR EACH ROW WHEN (NEW.actor_id IS NOT NULL AND NEW.action NOT IN ('submitted', 'grace_ended'))
  EXECUTE FUNCTION audit_verification_event();

CREATE FUNCTION audit_billing_grant()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('billing',
    CASE NEW.kind WHEN 'pro' THEN 'pro_granted' ELSE 'trial_extended' END, NEW.masjid_id,
    jsonb_build_object('reason', NEW.reason, 'until', NEW.ends_at), NEW.granted_by);
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_grant AFTER INSERT ON masjid_billing_grants
  FOR EACH ROW WHEN (NEW.granted_by IS NOT NULL)
  EXECUTE FUNCTION audit_billing_grant();

-- `tax-exemptions` decides with the service role, so the person comes from the row.
CREATE FUNCTION audit_tax_exemption()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('billing', 'certificate_' || NEW.status, NEW.masjid_id,
    jsonb_build_object('reason', NEW.rejection_reason, 'state', NEW.state, 'until', NEW.expires_at),
    NEW.decided_by);
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_decision AFTER UPDATE ON tax_exemption_certificates
  FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.decided_by IS NOT NULL)
  EXECUTE FUNCTION audit_tax_exemption();

-- One entry for all the reports dismissed together. Reports closed by a removal
-- or suspension are covered by that action's own entry.
CREATE FUNCTION audit_dismissed_reports()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('reports', 'reports_dismissed', d.masjid_id,
    jsonb_build_object('kind', d.target_kind, 'count', d.count), d.resolved_by)
  FROM (
    SELECT n.masjid_id, n.target_kind, n.target_id, n.resolved_by, count(*) AS count
    FROM new_rows n
    JOIN old_rows o ON o.id = n.id
    WHERE o.resolved_at IS NULL AND n.resolution = 'dismissed' AND n.resolved_by IS NOT NULL
    GROUP BY 1, 2, 3, 4
  ) d;
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_dismissed AFTER UPDATE ON masjid_reports
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION audit_dismissed_reports();

-- Only set_feed_item_removal() changes these; keep_removal undoes any other write.
CREATE FUNCTION audit_feed_item_removal()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('reports',
    CASE WHEN NEW.removed_at IS NULL THEN 'item_restored' ELSE 'item_removed' END, NEW.masjid_id,
    jsonb_build_object('kind', TG_ARGV[0], 'title', nullif(NEW.title, ''), 'reason', NEW.removal_reason));
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_removal AFTER UPDATE ON announcements
  FOR EACH ROW WHEN (OLD.removed_at IS DISTINCT FROM NEW.removed_at)
  EXECUTE FUNCTION audit_feed_item_removal('announcement');
CREATE TRIGGER audit_removal AFTER UPDATE ON events
  FOR EACH ROW WHEN (OLD.removed_at IS DISTINCT FROM NEW.removed_at)
  EXECUTE FUNCTION audit_feed_item_removal('event');
CREATE TRIGGER audit_removal AFTER UPDATE ON posts
  FOR EACH ROW WHEN (OLD.removed_at IS DISTINCT FROM NEW.removed_at)
  EXECUTE FUNCTION audit_feed_item_removal('post');

CREATE FUNCTION audit_support_reply()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('support', 'support_replied',
    (SELECT masjid_id FROM support_requests WHERE id = NEW.request_id),
    jsonb_build_object('request_id', NEW.request_id), NEW.created_by);
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_reply AFTER INSERT ON support_replies
  FOR EACH ROW WHEN (NEW.from_team)
  EXECUTE FUNCTION audit_support_reply();

CREATE FUNCTION audit_masjid_note()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('support', 'note_added', NEW.masjid_id, '{}', NEW.author_id);
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_note AFTER INSERT ON masjid_notes
  FOR EACH ROW EXECUTE FUNCTION audit_masjid_note();

CREATE FUNCTION audit_saved_reply()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM log_platform_action('support',
    CASE TG_OP
      WHEN 'INSERT' THEN 'saved_reply_added'
      WHEN 'UPDATE' THEN 'saved_reply_changed'
      ELSE 'saved_reply_deleted'
    END,
    NULL, jsonb_build_object('title', CASE WHEN TG_OP = 'DELETE' THEN OLD.title ELSE NEW.title END));
  RETURN NULL;
END;
$$;

CREATE TRIGGER audit_saved_reply AFTER INSERT OR UPDATE OR DELETE ON support_saved_replies
  FOR EACH ROW EXECUTE FUNCTION audit_saved_reply();

REVOKE ALL ON FUNCTION audit_verification_event(), audit_billing_grant(), audit_tax_exemption(),
  audit_dismissed_reports(), audit_feed_item_removal(), audit_support_reply(),
  audit_masjid_note(), audit_saved_reply()
  FROM PUBLIC, anon, authenticated;

-- ============================================
-- What support can do
-- ============================================
-- Unchanged apart from is_platform_member(), and logging a status change.

CREATE OR REPLACE FUNCTION reply_to_support_request(p_request_id UUID, p_message TEXT)
RETURNS support_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_request support_requests;
BEGIN
  IF NOT is_platform_member() THEN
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

CREATE OR REPLACE FUNCTION set_support_request_status(p_request_id UUID, p_status TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_old support_requests;
BEGIN
  IF NOT is_platform_member() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_old FROM support_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support request not found' USING ERRCODE = 'P0002';
  END IF;

  UPDATE support_requests SET status = p_status WHERE id = p_request_id;

  IF v_old.status IS DISTINCT FROM p_status THEN
    PERFORM log_platform_action('support', 'support_status_changed', v_old.masjid_id,
      jsonb_build_object('request_id', p_request_id, 'status', p_status));
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION get_platform_masjid_screens(p_masjid_id UUID)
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
  IF NOT is_platform_member() THEN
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

CREATE OR REPLACE FUNCTION add_masjid_note(p_masjid_id UUID, p_note TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_platform_member() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  INSERT INTO masjid_notes (masjid_id, note, author_id, author_email)
  VALUES (p_masjid_id, btrim(p_note), auth.uid(), auth.jwt() ->> 'email');
END;
$$;

CREATE OR REPLACE FUNCTION get_masjid_app_status(p_masjid_id UUID DEFAULT NULL)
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
     OR (v_id IS DISTINCT FROM get_user_masjid_id() AND NOT is_platform_member()) THEN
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

-- ============================================
-- Managing the team, full access only
-- ============================================

CREATE FUNCTION get_platform_team()
RETURNS TABLE (
  user_id UUID,
  email TEXT,
  role TEXT,
  added_at TIMESTAMPTZ,
  last_sign_in_at TIMESTAMPTZ
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT a.user_id, u.email::TEXT, a.role, a.created_at, u.last_sign_in_at
  FROM platform_admins a
  JOIN auth.users u ON u.id = a.user_id
  ORDER BY a.role, a.created_at;
END;
$$;

-- Sign-ups don't prove who owns an email address, so nobody is added by email
-- alone. An admin makes a link and sends it to the person themselves; it works
-- once, for 7 days, for the account with that email. Only a hash is stored.
CREATE TABLE platform_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND email LIKE '%_@_%'),
  role TEXT NOT NULL CHECK (role IN ('admin', 'support')),
  token_hash TEXT NOT NULL UNIQUE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '7 days'
);

CREATE INDEX idx_platform_invites_created_by ON platform_invites (created_by);

ALTER TABLE platform_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON platform_invites FROM anon, authenticated;
GRANT SELECT (id, email, role, created_at, expires_at) ON platform_invites TO authenticated;

CREATE POLICY "Platform admins can view invites"
  ON platform_invites FOR SELECT TO authenticated
  USING ((SELECT is_platform_admin()));

-- Returns the token for the link. Inviting the same email again replaces the old link.
CREATE FUNCTION create_platform_invite(p_email TEXT, p_role TEXT)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_email TEXT := lower(btrim(p_email));
  v_token TEXT := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (
    SELECT 1 FROM platform_admins a JOIN auth.users u ON u.id = a.user_id
    WHERE lower(u.email) = v_email
  ) THEN
    RAISE EXCEPTION 'They are already on the team' USING ERRCODE = '55000';
  END IF;

  INSERT INTO platform_invites (email, role, token_hash, created_by)
  VALUES (v_email, p_role, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), auth.uid())
  ON CONFLICT (email) DO UPDATE
  SET role = EXCLUDED.role,
      token_hash = EXCLUDED.token_hash,
      created_by = EXCLUDED.created_by,
      created_at = now(),
      expires_at = EXCLUDED.expires_at;

  PERFORM log_platform_action('team', 'member_invited', NULL,
    jsonb_build_object('member', v_email, 'role', p_role));
  RETURN v_token;
END;
$$;

CREATE FUNCTION cancel_platform_invite(p_invite_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_invite platform_invites;
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  DELETE FROM platform_invites WHERE id = p_invite_id RETURNING * INTO v_invite;
  IF FOUND THEN
    PERFORM log_platform_action('team', 'invite_cancelled', NULL,
      jsonb_build_object('member', v_invite.email, 'role', v_invite.role));
  END IF;
END;
$$;

-- Joins the caller to the team and returns their role. The invite stops working
-- if whoever made it has since lost full access.
CREATE FUNCTION accept_platform_invite(p_token TEXT)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_invite platform_invites;
  v_email TEXT;
BEGIN
  SELECT i.* INTO v_invite
  FROM platform_invites i
  JOIN platform_admins a ON a.user_id = i.created_by AND a.role = 'admin'
  WHERE i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    AND i.expires_at > now()
  FOR UPDATE OF i;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This invite has expired or was already used. Ask for a new one.'
      USING ERRCODE = 'P0002';
  END IF;

  SELECT lower(email) INTO v_email FROM auth.users WHERE id = auth.uid();
  IF v_email IS DISTINCT FROM v_invite.email THEN
    RAISE EXCEPTION 'This invite is for %. Sign in with that email to use it.', v_invite.email
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO platform_admins (user_id, role, added_by)
  VALUES (auth.uid(), v_invite.role, v_invite.created_by)
  ON CONFLICT (user_id) DO NOTHING;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You are already on the team' USING ERRCODE = '55000';
  END IF;
  DELETE FROM platform_invites WHERE id = v_invite.id;

  PERFORM log_platform_action('team', 'member_joined', NULL,
    jsonb_build_object('member', v_email, 'role', v_invite.role));
  RETURN v_invite.role;
END;
$$;

-- Gives a team member another role, or removes them when p_role is NULL. Nobody
-- can change themselves, so someone with full access always remains.
CREATE FUNCTION set_platform_member_role(p_user_id UUID, p_role TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_old_role TEXT;
BEGIN
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  -- One change at a time, checked again after waiting: two admins removing each
  -- other at once would otherwise leave nobody.
  LOCK TABLE platform_admins IN SHARE ROW EXCLUSIVE MODE;
  IF NOT is_platform_admin() THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You can''t change your own access. Ask another admin.' USING ERRCODE = '22023';
  END IF;

  SELECT role INTO v_old_role FROM platform_admins WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'They are no longer on the team' USING ERRCODE = 'P0002';
  END IF;
  IF v_old_role = p_role THEN
    RETURN;
  END IF;

  IF p_role IS NULL THEN
    DELETE FROM platform_admins WHERE user_id = p_user_id;
  ELSE
    UPDATE platform_admins SET role = p_role WHERE user_id = p_user_id;
  END IF;
  -- Invites they made go with their full access, and don't return with it.
  IF p_role IS DISTINCT FROM 'admin' THEN
    DELETE FROM platform_invites WHERE created_by = p_user_id;
  END IF;

  PERFORM log_platform_action('team',
    CASE WHEN p_role IS NULL THEN 'member_removed' ELSE 'member_role_changed' END, NULL,
    jsonb_build_object(
      'member', (SELECT email FROM auth.users WHERE id = p_user_id), 'role', p_role
    ));
END;
$$;

REVOKE ALL ON FUNCTION get_platform_team() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION create_platform_invite(TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION cancel_platform_invite(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION accept_platform_invite(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION set_platform_member_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_platform_team() TO authenticated;
GRANT EXECUTE ON FUNCTION create_platform_invite(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION cancel_platform_invite(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION accept_platform_invite(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION set_platform_member_role(UUID, TEXT) TO authenticated;

-- ============================================
-- What the existing records tell us
-- ============================================
-- Earlier status changes and removals that were undone were never recorded.

INSERT INTO platform_audit_log
  (category, action, masjid_id, masjid_name, actor_id, actor_email, details, created_at)
SELECT h.category, h.action, h.masjid_id, p.name, h.actor_id, coalesce(u.email, h.actor_email),
  jsonb_strip_nulls(h.details), h.created_at
FROM (
  SELECT 'verification' AS category, action, masjid_id, actor_id, actor_email,
    jsonb_build_object('reason', reason, 'note', note, 'until', grace_until) AS details, created_at
  FROM masjid_verification_events
  WHERE action NOT IN ('submitted', 'grace_ended') AND (actor_id IS NOT NULL OR actor_email IS NOT NULL)
  UNION ALL
  SELECT 'billing', CASE kind WHEN 'pro' THEN 'pro_granted' ELSE 'trial_extended' END,
    masjid_id, granted_by, granted_by_email,
    jsonb_build_object('reason', reason, 'until', ends_at), created_at
  FROM masjid_billing_grants
  WHERE granted_by IS NOT NULL OR granted_by_email IS NOT NULL
  UNION ALL
  SELECT 'billing', 'certificate_' || status, masjid_id, decided_by, NULL,
    jsonb_build_object('reason', rejection_reason, 'state', state, 'until', expires_at), decided_at
  FROM tax_exemption_certificates
  WHERE status <> 'pending' AND decided_at IS NOT NULL
  UNION ALL
  SELECT 'reports', 'reports_dismissed', masjid_id, resolved_by, NULL,
    jsonb_build_object('kind', target_kind, 'count', count(*)), resolved_at
  FROM masjid_reports
  WHERE resolution = 'dismissed'
  GROUP BY masjid_id, resolved_by, target_kind, target_id, resolved_at
  UNION ALL
  SELECT 'reports', 'item_removed', masjid_id, removed_by, NULL,
    jsonb_build_object('kind', kind, 'title', nullif(title, ''), 'reason', removal_reason), removed_at
  FROM (
    SELECT 'announcement' AS kind, masjid_id, title, removal_reason, removed_by, removed_at FROM announcements
    UNION ALL
    SELECT 'event', masjid_id, title, removal_reason, removed_by, removed_at FROM events
    UNION ALL
    SELECT 'post', masjid_id, title, removal_reason, removed_by, removed_at FROM posts
  ) items
  WHERE removed_at IS NOT NULL
  UNION ALL
  SELECT 'support', 'support_replied', q.masjid_id, r.created_by, NULL,
    jsonb_build_object('request_id', r.request_id), r.created_at
  FROM support_replies r
  JOIN support_requests q ON q.id = r.request_id
  WHERE r.from_team
  UNION ALL
  SELECT 'support', 'note_added', masjid_id, author_id, author_email, '{}'::JSONB, created_at
  FROM masjid_notes
) h
JOIN masjid_profiles p ON p.id = h.masjid_id
LEFT JOIN auth.users u ON u.id = h.actor_id;
