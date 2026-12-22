import type {
  ReportReason,
  ReportResolution,
  ReportTargetKind,
  VerificationDocumentKind,
  VerificationEventAction,
} from '@/types';

export const DOCUMENT_KIND_LABELS: Record<VerificationDocumentKind, string> = {
  existence: 'Proof the masjid exists',
  representation: 'Proof the applicant represents it',
  photo: 'Photo of the masjid',
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  fake_masjid: 'Fake masjid',
  wrong_information: 'Wrong information',
  inappropriate_content: 'Inappropriate content',
  other: 'Other',
  wrong_timings: 'Wrong timings',
  wrong_location: 'Wrong location',
  closed_or_duplicate: 'Closed or duplicate',
};

export const REPORT_TARGET_LABELS: Record<ReportTargetKind, string> = {
  masjid: 'Masjid',
  announcement: 'Announcement',
  event: 'Event',
  post: 'Post',
};

export const REPORT_RESOLUTION_LABELS: Record<ReportResolution, string> = {
  dismissed: 'Dismissed',
  removed: 'Removed from the app',
  suspended: 'Masjid suspended',
};

export const VERIFICATION_EVENT_LABELS: Record<VerificationEventAction, string> = {
  submitted: 'Submitted for review',
  verified: 'Verified',
  verification_removed: 'Verification removed',
  rejected: 'Rejected',
  grace_given: 'Grace period given',
  grace_ended: 'Grace period ended',
  suspended: 'Suspended',
  restored: 'Restored',
};
