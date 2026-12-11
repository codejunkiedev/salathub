import type {
  ReportReason,
  ReportResolution,
  ReportTargetKind,
  VerificationDocumentKind,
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
