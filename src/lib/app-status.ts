import { format } from 'date-fns';
import type { MasjidAppStatus } from '@/types';

/** Where a reason is fixed. Each page maps these to its own links. */
export type AppStatusFix = 'verification' | 'suspension' | 'listing' | 'location';

export interface AppStatusReason {
  fix: AppStatusFix;
  text: string;
}

export interface AppFeature {
  key: string;
  label: string;
  on: boolean;
  needs: string;
  pro?: boolean;
}

const day = (value: string) => format(new Date(value), 'd MMM yyyy');

const UNVERIFIED_TEXT = {
  not_submitted: 'Not verified: no documents have been submitted.',
  pending: 'Not verified yet: the documents are being reviewed.',
  rejected: "Not verified: verification wasn't approved.",
};

/** Whether the masjid may be shown in the app, before its own switch and location. */
export const isCleared = (status: MasjidAppStatus) =>
  !status.suspended && (status.status === 'verified' || !!status.grace_until);

export const canBeListed = (status: MasjidAppStatus) => isCleared(status) && status.has_location;

/** Everything keeping the masjid out of the app; empty when it is in the app. */
export function appStatusReasons(status: MasjidAppStatus): AppStatusReason[] {
  if (status.in_app) return [];
  const reasons: AppStatusReason[] = [];

  if (status.suspended) {
    reasons.push({
      fix: 'suspension',
      text: status.suspension_reason
        ? `Suspended by the SalatHub team: ${status.suspension_reason}`
        : 'Suspended by the SalatHub team.',
    });
  }
  if (status.status !== 'verified' && !status.grace_until) {
    reasons.push({ fix: 'verification', text: UNVERIFIED_TEXT[status.status] });
    if (status.grace_ended) {
      reasons.push({ fix: 'verification', text: 'The grace period to get verified has ended.' });
    }
  }
  if (!status.listed) {
    reasons.push({ fix: 'listing', text: 'Listing in the Alkhairia app is not switched on.' });
  }
  if (!status.has_location) {
    reasons.push({ fix: 'location', text: 'No location is set in the masjid profile.' });
  }
  return reasons;
}

export const graceNote = (status: MasjidAppStatus) =>
  status.status !== 'verified' && status.grace_until
    ? `Grace period until ${day(status.grace_until)}. The masjid has to be verified by then to stay in the app.`
    : null;

export function appFeatures(status: MasjidAppStatus): AppFeature[] {
  const { in_app: inApp } = status;
  const has = (feature: string) => status.features.includes(feature);
  const live = status.screens - status.paused_screens;
  const paused = status.paused_screens > 0 ? `, ${status.paused_screens} paused` : '';

  return [
    {
      key: 'screens',
      label: 'Screens and prayer times on screens',
      on: true,
      needs: `Always on. The plan allows ${status.screen_limit} ${status.screen_limit === 1 ? 'screen' : 'screens'}: ${live} live${paused}.`,
    },
    {
      key: 'directory',
      label: "Listed in the app's search and directory",
      on: inApp,
      needs: 'Needs the masjid to be in the app.',
    },
    {
      key: 'follow_qr',
      label: 'Follow QR code on screens',
      on: inApp && status.follow_qr_screens > 0,
      needs: "Needs the masjid to be in the app, and the code switched on in a screen's settings.",
    },
    {
      key: 'prayer_times',
      label: 'Prayer times in the app',
      on: inApp && status.has_location,
      needs: 'Needs the masjid to be in the app, with a location.',
    },
    {
      key: 'announcements',
      label: 'Announcements in the app',
      on: inApp,
      needs: 'Needs the masjid to be in the app.',
    },
    {
      key: 'events',
      label: 'Events in the app',
      on: inApp && has('events'),
      needs: 'Needs the masjid to be in the app, and Pro.',
      pro: true,
    },
    {
      key: 'posts',
      label: 'Posts in the app',
      on: inApp && has('posts'),
      needs: 'Needs the masjid to be in the app, and Pro.',
      pro: true,
    },
    {
      key: 'notify_times',
      label: 'Notifications: prayer time changes',
      on: inApp && status.has_location,
      needs: 'Needs the masjid to be in the app, with a location.',
    },
    {
      key: 'notify_announcements',
      label: 'Notifications: new announcements',
      on: inApp && status.notify_announcements,
      needs: 'Needs the masjid to be in the app, and its notification switch.',
    },
    {
      key: 'notify_events',
      label: 'Notifications: new events',
      on: inApp && status.notify_events,
      needs: 'Needs the masjid to be in the app, its notification switch, and Pro.',
      pro: true,
    },
    {
      key: 'notify_posts',
      label: 'Notifications: new posts',
      on: inApp && status.notify_posts,
      needs: 'Needs the masjid to be in the app, its notification switch, and Pro.',
      pro: true,
    },
    {
      key: 'messages',
      label: 'Notifications: messages to followers',
      on: inApp && has('follower_messages'),
      needs: 'Needs the masjid to be in the app, and Pro.',
      pro: true,
    },
  ];
}
