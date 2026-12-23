import {
  Theme,
  type BillingInvoice,
  type DisplayScreen,
  type MasjidAppStatus,
  type MasjidBilling,
  type MasjidProfile,
  type MasjidReport,
  type MasjidVerification,
  type PlatformSupportRequest,
  type TaxExemptionCertificate,
  type VerificationDocument,
} from '@/types';

/*
 * Stand-ins for records still loading, shown greyed out by SkeletonMask. They are
 * never readable: each only needs to take the space a typical record does.
 */

const DATE = '2026-01-01T12:00:00Z';
const ID = 'placeholder';
const TEXT = 'A line of placeholder text';

const base = { id: ID, user_id: ID, masjid_id: ID, created_at: DATE, updated_at: DATE };

export const PLACEHOLDER_PROFILE: MasjidProfile = {
  ...base,
  logo_url: '/icons/logo.svg',
  name: 'Name of the masjid',
  name_ur: '',
  name_ar: '',
  area: 'Area, City',
  area_ur: '',
  area_ar: '',
  latitude: 0,
  longitude: 0,
  timezone: 'UTC',
  contact_number: '000 0000000',
  contact_email: 'name@example.com',
  website: 'example.com',
  listed: true,
  in_app: true,
};

export const PLACEHOLDER_VERIFICATION: MasjidVerification = {
  masjid_id: ID,
  status: 'verified',
  rejection_reason: null,
  submitted_at: DATE,
  decided_at: DATE,
  grace_until: null,
  suspended_at: null,
  suspension_reason: null,
};

export const PLACEHOLDER_DOCUMENT: VerificationDocument = {
  id: ID,
  masjid_id: ID,
  kind: 'existence',
  storage_path: '',
  file_name: 'document.pdf',
  content_type: 'application/pdf',
  size_bytes: 100000,
  created_at: DATE,
};

export const PLACEHOLDER_APP_STATUS: MasjidAppStatus = {
  masjid_id: ID,
  in_app: true,
  listed: true,
  has_location: true,
  status: 'verified',
  grace_until: null,
  grace_ended: false,
  suspended: false,
  suspension_reason: null,
  plan: 'pro',
  features: [],
  screens: 1,
  paused_screens: 0,
  screen_limit: 1,
  follow_qr_screens: 0,
  notify_announcements: true,
  notify_events: true,
  notify_posts: true,
};

export const PLACEHOLDER_BILLING: MasjidBilling = {
  masjid_id: ID,
  plan: 'pro',
  status: 'active',
  currency: 'usd',
  extra_screens: 0,
  trial_ends_at: null,
  renews_at: DATE,
  grace_ends_at: null,
  granted_until: null,
  stripe_customer_id: ID,
};

export const PLACEHOLDER_INVOICE: BillingInvoice = {
  id: ID,
  number: null,
  date: DATE,
  amount: 100,
  currency: 'usd',
  status: 'paid',
  url: null,
};

export const PLACEHOLDER_CERTIFICATE: TaxExemptionCertificate = {
  id: ID,
  masjid_id: ID,
  state: 'TX',
  storage_path: '',
  file_name: 'certificate.pdf',
  content_type: 'application/pdf',
  size_bytes: 0,
  status: 'pending',
  rejection_reason: null,
  expires_at: null,
  decided_at: null,
  created_at: DATE,
};

export const PLACEHOLDER_SCREEN: DisplayScreen = {
  ...base,
  name: 'Name of the screen',
  code: 'ABC123',
  orientation: 'landscape',
  show_prayer_times: true,
  show_weather: true,
  show_follow_qr: true,
  theme: Theme.Theme1,
  custom_theme: null,
  language: 'en',
  slide_interval_seconds: 5,
  prayer_alert_triggers: [],
};

export const PLACEHOLDER_REPORT: MasjidReport = {
  id: ID,
  masjid_id: ID,
  target_kind: 'announcement',
  target_id: ID,
  reason: 'other',
  details: null,
  resolved_at: null,
  resolution: null,
  created_at: DATE,
  masjid: {
    id: ID,
    name: PLACEHOLDER_PROFILE.name,
    area: PLACEHOLDER_PROFILE.area,
    logo_url: '',
    listed: true,
    in_app: true,
    created_at: DATE,
    verification: PLACEHOLDER_VERIFICATION,
    billing: null,
  },
};

export const PLACEHOLDER_REPORT_TARGET = {
  id: ID,
  title: TEXT,
  description: TEXT,
  removed_at: null,
  removal_reason: null,
};

export const PLACEHOLDER_SUPPORT_REQUEST: PlatformSupportRequest = {
  id: ID,
  masjid_id: ID,
  topic: 'question',
  message: TEXT,
  screenshot_path: null,
  status: 'open',
  created_by_email: null,
  created_at: DATE,
  last_message_at: DATE,
  masjid_seen_at: DATE,
  replies: [
    {
      id: `${ID}-reply`,
      message: TEXT,
      screenshot_path: null,
      from_team: true,
      created_by_email: null,
      created_at: DATE,
    },
  ],
  masjid: { id: ID, name: PLACEHOLDER_PROFILE.name, area: PLACEHOLDER_PROFILE.area, logo_url: '' },
};
