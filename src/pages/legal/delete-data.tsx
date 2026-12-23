import { Link } from 'react-router';
import { PublicRoutes } from '@/constants/routes';
import { LegalLayout } from './legal-layout';

const SUPPORT_EMAIL = 'admin@shaykhrahmatalamjan.com';

export default function DeleteData() {
  return (
    <LegalLayout title='Delete your data' lastUpdated='23 December 2026'>
      <p>
        This page explains how to have your data deleted from the <strong>Alkhairia</strong> app,
        the <strong>SalatHub</strong> TV app and the SalatHub website. They are published by
        Collections of Shaykh Rahmat Alam Jan LLC, shown on Google Play as Shaykh Rahmat Alam Jan.
      </p>

      <h2>How to ask us to delete your data</h2>
      <ol>
        <li>
          Email <a href={`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20data`}>{SUPPORT_EMAIL}</a>{' '}
          with the subject <strong>Delete my data</strong>.
        </li>
        <li>
          Tell us which app you use, and what you would like deleted. The sections below say what to
          include so that we can find it.
        </li>
        <li>
          We delete the data within <strong>30 days</strong> and reply to tell you when it is done.
          We may first need to ask a question to make sure the data is yours.
        </li>
      </ol>

      <h2>Alkhairia app</h2>
      <p>The app has no accounts, and you can delete most data yourself:</p>
      <ul>
        <li>
          <strong>Data on your device:</strong> uninstall the app. This removes the masjids you
          follow, your settings and everything else the app has saved on the device.
        </li>
        <li>
          <strong>Data stored for masjid alerts:</strong> turn off masjid alerts in the app. The
          switch is called <strong>Alert me when my masjid changes its timings</strong> or{' '}
          <strong>Timings and messages</strong>, depending on your version. This deletes your
          notification token and the list of masjids you follow from our servers the next time the
          app can reach them. Do this before you uninstall the app.
        </li>
        <li>
          <strong>Reports you have sent:</strong> email us as described above. Include the masjid or
          post you reported, roughly when, and what you wrote, because reports do not carry your
          name.
        </li>
      </ul>

      <h2>SalatHub TV app</h2>
      <p>The app has no accounts. A TV is paired with a screen code from the masjid.</p>
      <ul>
        <li>
          <strong>Data on the TV:</strong> log out in the app to remove the screen code, and
          uninstall the app to remove the rest.
        </li>
        <li>
          <strong>The screen on our servers:</strong> a masjid administrator can delete it under{' '}
          <strong>Screens</strong> in the SalatHub dashboard. This deletes the screen, its code and
          the time it last checked in.
        </li>
      </ul>

      <h2>SalatHub accounts</h2>
      <p>
        If you manage a masjid on SalatHub, email us from the address you sign in with and include
        the masjid&apos;s name. We delete your account, the masjid&apos;s profile, and its screens,
        prayer times, announcements, events and posts. Its screens stop working and it is removed
        from the Alkhairia app. This cannot be undone.
      </p>
      <p>
        If you are a moderator, the masjid&apos;s administrator can remove your account, or you can
        email us.
      </p>

      <h2>What we keep, and for how long</h2>
      <ul>
        <li>
          <strong>Crash and error reports</strong> are held by Sentry, our error monitoring
          provider, for up to 90 days. A sample of performance measurements can be kept for up to 13
          months.
        </li>
        <li>
          <strong>Usage and performance data</strong> is held by Expo, which provides the technology
          the apps are built with. Detailed records are deleted after about 3 months. Expo can keep
          combined usage figures for longer.
        </li>
        <li>
          <strong>Payment records</strong> for SalatHub Pro are kept for as long as tax and
          accounting law requires.
        </li>
        <li>
          <strong>Records of actions by our team</strong>, such as reviewing a masjid, are kept to
          protect the service from abuse. They can include the masjid&apos;s name.
        </li>
      </ul>
      <p>
        In the apps, crash and usage data is linked to a random identifier, not to your name, so we
        usually cannot find one person&apos;s records. They are removed at the end of the periods
        above.
      </p>

      <p>
        Our <Link to={PublicRoutes.PrivacyPolicy}>Privacy Policy</Link> explains what we collect and
        why. For anything else, see <Link to={PublicRoutes.AppSupport}>Support</Link>.
      </p>
    </LegalLayout>
  );
}
