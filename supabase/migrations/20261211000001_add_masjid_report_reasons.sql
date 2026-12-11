-- ============================================
-- Report reasons from the Alkhairia redesign (PB-115)
-- ============================================
-- The new report sheet (M8) asks what's wrong with a masjid more precisely.
-- The first four reasons stay: older app versions still send them, and
-- reports on feed items keep using them.

ALTER TABLE masjid_reports DROP CONSTRAINT masjid_reports_reason_check;

ALTER TABLE masjid_reports ADD CONSTRAINT masjid_reports_reason_check CHECK (
  reason IN (
    'fake_masjid',
    'wrong_information',
    'inappropriate_content',
    'other',
    'wrong_timings',
    'wrong_location',
    'closed_or_duplicate'
  )
);
