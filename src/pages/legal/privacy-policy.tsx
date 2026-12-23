import { Link } from 'react-router';
import { PublicRoutes } from '@/constants/routes';
import { LegalLayout } from './legal-layout';

export default function PrivacyPolicy() {
  return (
    <LegalLayout title='Privacy Policy' lastUpdated='23 December 2026'>
      <p>
        This Privacy Policy explains how <strong>SalatHub</strong> ("we", "us", "our") collects,
        uses, and protects information about administrators, moderators, display operators,
        visitors, and people who use the Alkhairia mobile app ("you") when you use the SalatHub
        application, the SalatHub TV app, the Alkhairia app and related services (the "Services").
      </p>
      <p>By using the Services, you consent to the practices described in this Privacy Policy.</p>

      <h2>1. Who We Are</h2>
      <p>
        SalatHub is a software-as-a-service platform that helps masjids manage prayer timings,
        announcements, posts, events, Quranic ayat and hadith content, and the digital displays
        shown inside their facilities.
      </p>
      <p>
        We also publish the <strong>Alkhairia</strong> mobile app, which lets anyone find masjids
        that use SalatHub and have chosen to be listed, follow them, and see their prayer times,
        announcements, events and posts. Section 7 explains what the app collects.
      </p>
      <p>
        The <strong>SalatHub TV app</strong> shows a masjid's display on a television. Section 8
        explains what it collects.
      </p>
      <p>
        If you have questions about this Privacy Policy or your data, you can contact us at{' '}
        <Link to={PublicRoutes.AppSupport}>salathub.alkhairia.org/support</Link> or by email at{' '}
        <a href='mailto:admin@shaykhrahmatalamjan.com'>admin@shaykhrahmatalamjan.com</a>.
      </p>

      <h2>2. Information We Collect</h2>

      <h3>2.1 Information You Provide Directly</h3>
      <ul>
        <li>
          <strong>Account information:</strong> Email address and password used to sign in,
          masjid/organisation name, role (admin or moderator), and contact details you choose to
          add.
        </li>
        <li>
          <strong>Masjid profile:</strong> Masjid name, address, geographic coordinates, prayer
          calculation preferences, jamaat times, logo, and other configuration you provide.
        </li>
        <li>
          <strong>Content you upload:</strong> Announcements, posts, event details, ayat/hadith
          slide designs, images, YouTube video links, and any other content you publish to your
          displays or to the Alkhairia app.
        </li>
        <li>
          <strong>Display registration:</strong> Screen names, orientation, location labels, and the
          screen codes generated to pair physical displays with your account.
        </li>
        <li>
          <strong>Communications:</strong> Messages or feedback you send through the Support form or
          by email.
        </li>
      </ul>

      <h3>2.2 Information Collected Automatically</h3>
      <ul>
        <li>
          <strong>Log and device data:</strong> IP address, browser type, device information, the
          pages you visit within the app, and timestamps of significant actions (for example,
          last-active time on your account).
        </li>
        <li>
          <strong>Error and performance data:</strong> When something goes wrong, our error
          monitoring provider records details about the error (such as a stack trace, browser
          information, and the user identifier associated with the session) so we can diagnose and
          fix the issue.
        </li>
        <li>
          <strong>Cookies and local storage:</strong> Small data files stored on your device to keep
          you signed in, remember preferences (such as theme and sidebar state), and keep a paired
          display screen authenticated between visits.
        </li>
      </ul>

      <h2>3. How We Use Your Information</h2>
      <ul>
        <li>
          <strong>To provide the Services</strong> — authenticate you, sync your masjid
          configuration, render your displays, and deliver the content you publish.
        </li>
        <li>
          <strong>To maintain account security</strong> — detect suspicious activity, recover
          accounts, and protect against abuse.
        </li>
        <li>
          <strong>To respond to your inquiries</strong> sent through Support, email, or other
          channels.
        </li>
        <li>
          <strong>To improve the Services</strong> — diagnose bugs, monitor performance, and
          understand which features are useful.
        </li>
        <li>
          <strong>To send service-related communications</strong> — for example, password resets,
          security notices, or notices about material changes to the Services.
        </li>
        <li>
          <strong>To comply with legal obligations</strong> and enforce our Terms &amp; Conditions.
        </li>
      </ul>

      <h2>4. Legal Bases for Processing</h2>
      <p>
        Depending on your jurisdiction, we may rely on different legal bases to process your
        personal data:
      </p>
      <ul>
        <li>
          The <strong>performance of a contract</strong> (providing the Services you signed up for).
        </li>
        <li>
          Your <strong>consent</strong>, where required (for example, optional communications).
        </li>
        <li>
          Our <strong>legitimate interests</strong> in operating, securing, and improving the
          Services.
        </li>
        <li>
          <strong>Compliance with legal obligations</strong>, such as tax, accounting, or
          law-enforcement requirements.
        </li>
      </ul>

      <h2>5. How We Share Your Information</h2>
      <p>We do not sell your personal information.</p>
      <p>We share information with:</p>
      <ul>
        <li>
          <strong>Infrastructure and service providers</strong> who help us operate the Services,
          including our database, authentication and file storage provider (Supabase), error and
          performance monitoring (Sentry), and our email/transactional message providers.
        </li>
        <li>
          <strong>Third-party content sources</strong> we integrate with, such as Quran and hadith
          data providers, the Al-Adhan prayer-time service, and YouTube (when you embed videos).
          These services have their own privacy policies governing the data they receive.
        </li>
        <li>
          <strong>Notification delivery services</strong> for the Alkhairia app: Expo, Google
          Firebase Cloud Messaging on Android, and the Apple Push Notification service on iOS. They
          receive the notification and the device token it is addressed to.
        </li>
        <li>
          <strong>Expo</strong>, which also receives usage, performance and error data from the
          Alkhairia app and the SalatHub TV app and delivers updates to them. Sections 7.6 and 8.4
          explain what it receives.
        </li>
        <li>
          <strong>Map providers</strong> for the Alkhairia app: Geoapify, which supplies the map
          images, and unpkg, which supplies the software that draws the map. Section 7.7 explains
          what they receive.
        </li>
        <li>
          <strong>Professional advisers</strong> (for example, legal or accounting advisers) where
          necessary.
        </li>
        <li>
          <strong>Authorities or law enforcement</strong> where required by law, court order, or to
          protect our rights or users.
        </li>
      </ul>

      <h2>6. Content You Publish</h2>
      <p>
        Content you publish through SalatHub (announcements, posts, events, ayat/hadith designs) is
        displayed inside your masjid's facilities through your registered screens. Announcements,
        events and posts can also appear in the Alkhairia app, where anyone can see them. You are
        responsible for the accuracy, legality, and appropriateness of that content. Where the
        Services allow you to add moderators, the masjid administrator remains responsible for
        oversight of moderator activity.
      </p>

      <h2>7. The Alkhairia Mobile App</h2>
      <p>
        The Alkhairia app has no accounts. It does not ask for your name, email address or phone
        number.
      </p>

      <h3>7.1 What is stored on your device</h3>
      <p>
        The masjids you follow, your primary masjid, prayer reminder settings, saved dhikr counts,
        display preferences, downloaded prayer times and posts, which items you have reported, and
        how many times you have opened the app and when it last asked you to rate it are stored on
        your device, together with a random identifier that the app creates when it is first needed.
        Prayer reminders are scheduled by your device itself; we are not involved in sending them.
        Uninstalling the app removes this data from your device. If your device backs up app data, a
        copy may be kept in that backup.
      </p>
      <p>
        The app also keeps a record of your daily practice on your device: the days you practised,
        the adhkar and other recitations you completed, your latest heart check-in, and your latest
        night review, including anything you write in it. We do not receive this record.
      </p>
      <p>
        From time to time the app may ask you to rate it. The rating window is shown by Apple or
        Google, not by us, and any rating or review you leave is handled by them under their own
        privacy policies. The app is not told whether you rated it. A written review is published on
        the store, where we and anyone else can read it, as with any other app.
      </p>
      <p>
        We do not store the list of masjids you follow on our servers unless you turn on{' '}
        <strong>Alert me when my masjid changes its timings</strong> (Section 7.3). To show you
        their prayer times and posts, the app does include the identifiers of those masjids in its
        requests to our servers, and to search by name it sends the text you type. We use these to
        answer the request and do not save them in our database.
      </p>

      <h3>7.2 Location</h3>
      <p>The app uses your location only if you allow it, and only for these purposes:</p>
      <ul>
        <li>
          <strong>Prayer times where you are:</strong> when you have not chosen a masjid, your
          device sends its location to the Al-Adhan prayer-time service to calculate the day's
          times.
        </li>
        <li>
          <strong>Masjids near you:</strong> the app sends an approximate location, rounded to about
          110 metres, to our servers to list nearby masjids, and to show distances when you search
          by name. We use it to answer that request and do not save it in our database.
        </li>
        <li>
          <strong>Qibla direction:</strong> the direction is worked out on your device from your
          location and motion sensors.
        </li>
        <li>
          <strong>The name of your area:</strong> to show the name of the place you are in, the app
          asks your device's own location service, provided by Apple or Google, which may receive
          your location to look it up.
        </li>
      </ul>
      <p>If you do not allow location, you can still find masjids by searching for them by name.</p>

      <h3>7.3 Alerts (optional)</h3>
      <p>
        If you turn on <strong>Alert me when my masjid changes its timings</strong> in the app's
        settings (called <strong>Timings and messages</strong> in older versions), we store the
        app's random identifier, your device's push notification token, whether the device runs
        Android or iOS, and the list of masjids you follow. We use this only to notify you when one
        of those masjids changes its prayer times, publishes an announcement, event or post, or
        sends a message.
      </p>
      <p>
        Turning the setting off deletes this information from our servers the next time the app can
        reach them. If you uninstall the app, the token stops working and we delete this information
        when the notification service reports that. Reports you have already sent are kept
        separately and are not deleted when you turn alerts off or uninstall the app.
      </p>

      <h3>7.4 Reports</h3>
      <p>
        You can report a masjid or one of its announcements, events or posts. We store what you
        reported, the reason you chose, any text you write, when you sent it, and the app's random
        identifier, which lets us recognise repeat reports and limit abuse. It is the same
        identifier used for alerts.
      </p>
      <p>
        Reports are seen by the SalatHub team, not by the masjid. If we act on a report we may tell
        the masjid that its content was reported and why we acted, but we do not give it your report
        or the app's identifier. Please do not include personal information in the text you write.
        To ask about a report you have sent, contact us at{' '}
        <Link to={PublicRoutes.AppSupport}>salathub.alkhairia.org/support</Link>.
      </p>

      <h3>7.5 Crash reports</h3>
      <p>
        If the app crashes or hits an error, it sends a report to our error monitoring provider,
        Sentry, containing the error details, your device model, operating system, the app version,
        a random identifier, and a record of recent activity in the app. That record includes the
        web addresses the app recently contacted, so a report can include your location, the text
        you searched for, and the masjids you follow or have viewed.
      </p>

      <h3>7.6 Usage and performance data</h3>
      <p>
        The app sends usage and performance data to Expo, which provides the technology the app is
        built with and delivers its updates. This includes when the app is opened, how long it and
        its screens take to load, which screens are opened, and errors and crashes, along with your
        device model, operating system, language, the app version and a random identifier. For a
        masjid's screens it can include which masjid was opened.
      </p>

      <h3>7.7 Map</h3>
      <p>
        If you open the map of masjids, the app loads it from Geoapify (map images) and unpkg (the
        software that draws the map). Both receive your IP address, and Geoapify can see which area
        of the map you view, which may be the area around you. If you tap Directions or an event's
        location, your device opens it in Google Maps, under Google's own privacy policy.
      </p>

      <h3>7.8 Network requests</h3>
      <p>
        Like any internet service, our servers and the other services named in this section see your
        IP address when the app contacts them. We use it briefly to limit abusive traffic and do not
        store it in our database. Our hosting provider may keep request logs for a limited period,
        and these can include the web addresses requested.
      </p>

      <h3>7.9 Camera</h3>
      <p>
        If you choose to scan a masjid's QR code, the app asks to use your camera. The camera is
        used only to read the code. The app does not save or send photos or video.
      </p>

      <h2>8. The SalatHub TV App</h2>
      <p>
        The SalatHub TV app shows a masjid's display on a television. It has no accounts: a screen
        is paired with the screen code from the masjid's SalatHub dashboard. The app does not ask
        for a name, email address or phone number, and it does not use the device's location, camera
        or microphone.
      </p>

      <h3>8.1 What is stored on the device</h3>
      <p>
        The screen code, the app's settings, a saved copy of the display so that it can keep showing
        content without a connection, and random identifiers used for the reports described below
        are stored on the device. Logging out removes the screen code, and uninstalling the app
        removes the rest. If the device backs up app data, a copy may be kept in that backup.
      </p>

      <h3>8.2 What a paired screen sends</h3>
      <p>
        The app sends the screen code to our servers to check it and to load that screen's content.
        While the display is open it also tells us about every 15 minutes that the screen is still
        running. We store the time of the last check-in with the screen.
      </p>
      <p>
        To show prayer times, dates and weather, the display can send the masjid's location, as
        entered in its profile, to the Al-Adhan prayer-time service and to OpenWeather. If the
        masjid shows a YouTube video, the video is loaded from YouTube.
      </p>

      <h3>8.3 Crash and error reports</h3>
      <p>
        If the app or the display it shows crashes or hits an error, it sends a report to our error
        monitoring provider, Sentry, containing the error details, the device model, operating
        system, the app version, a random identifier, and a record of recent activity. That record
        can include the web addresses recently contacted, the screen code, and a recording of what
        the display was showing around the time of the error. It does not record the room: the app
        has no access to a camera or microphone.
      </p>

      <h3>8.4 Usage and performance data</h3>
      <p>
        The app sends usage and performance data to Expo, which provides the technology the app is
        built with and delivers its updates. This includes when the app is opened, how long it takes
        to load, the state of its network connection, a summary of the network requests made while
        it starts (such as how many there were, their size and speed, and the name of the slowest
        server), and errors and crashes, along with the device model, operating system, language,
        the app version and a random identifier.
      </p>

      <h3>8.5 Permissions</h3>
      <p>
        If you turn on <strong>Start with the TV</strong>, the app may ask you to let it display
        over other apps. Android requires this before an app can open itself when the TV restarts.
        The app uses it only for that, and does not draw over or read other apps.
      </p>

      <h3>8.6 Network requests</h3>
      <p>
        Our servers and the other services named in this section see the device's IP address when
        the app contacts them, as with any internet service. Our hosting provider may keep request
        logs for a limited period, and these can include the web addresses requested.
      </p>

      <h2>9. Cookies and Similar Technologies</h2>
      <p>We use:</p>
      <ul>
        <li>
          <strong>Essential cookies and local storage</strong> required for the Services to function
          — for example, keeping you signed in and keeping a paired display screen authenticated.
        </li>
        <li>
          <strong>Preference storage</strong> for choices such as light/dark theme and sidebar
          state.
        </li>
        <li>
          <strong>Diagnostic data</strong> used by our error and performance monitoring tools.
        </li>
      </ul>
      <p>
        You can clear or block this storage through your browser settings, but doing so may sign you
        out and reset your preferences.
      </p>

      <h2>10. Data Retention</h2>
      <p>We retain your personal information for as long as necessary to:</p>
      <ul>
        <li>Provide the Services to you;</li>
        <li>Comply with legal, tax, and accounting requirements;</li>
        <li>Resolve disputes and enforce our agreements.</li>
      </ul>
      <p>
        When you delete your account or specific content, we will take reasonable steps to remove or
        anonymise the associated personal data, except where retention is required by law.
      </p>
      <p>
        For the Alkhairia app, the information described in Section 7.3 is kept only while{' '}
        <strong>Alert me when my masjid changes its timings</strong> is turned on, as described
        there. Reports described in Section 7.4 are kept separately from it.
      </p>

      <h2>11. Data Security</h2>
      <p>
        We take reasonable technical and organisational measures — including encrypted transport,
        access controls, and managed authentication — to protect your information against
        unauthorised access, loss, misuse, or alteration. However, no method of transmission over
        the internet or electronic storage is completely secure, and we cannot guarantee absolute
        security.
      </p>

      <h2>12. International Data Transfers</h2>
      <p>
        Our infrastructure providers may process your data in data centres located outside your
        country of residence. Where required by law, we rely on appropriate safeguards (such as
        standard contractual clauses) for such transfers. By using the Services, you consent to
        these transfers subject to applicable law.
      </p>

      <h2>13. Your Rights</h2>
      <p>
        Depending on your jurisdiction, you may have some or all of the following rights regarding
        your personal data:
      </p>
      <ul>
        <li>
          <strong>Access</strong> — request a copy of the personal data we hold about you.
        </li>
        <li>
          <strong>Rectification</strong> — request correction of inaccurate or incomplete data.
        </li>
        <li>
          <strong>Deletion</strong> — request deletion of your data, subject to legal exceptions.
        </li>
        <li>
          <strong>Restriction</strong> — limit how we use your data in certain cases.
        </li>
        <li>
          <strong>Objection</strong> — object to certain processing, including direct marketing.
        </li>
        <li>
          <strong>Withdraw consent</strong> at any time where processing is based on your consent.
        </li>
      </ul>
      <p>
        To exercise these rights, contact us at{' '}
        <Link to={PublicRoutes.AppSupport}>salathub.alkhairia.org/support</Link> or at{' '}
        <a href='mailto:admin@shaykhrahmatalamjan.com'>admin@shaykhrahmatalamjan.com</a>. We may
        need to verify your identity before fulfilling your request.
      </p>

      <h2>14. Children's Privacy</h2>
      <p>
        The SalatHub console is intended for use by masjid administrators and the moderators they
        appoint. The Alkhairia app is available to the general public and does not ask for your
        name, email address or phone number. We do not knowingly collect personal information from
        children. If you believe a child has provided us with personal data, please contact us and
        we will take appropriate action.
      </p>

      <h2>15. Third-Party Links and Embedded Content</h2>
      <p>
        The Services may link to or embed content from third-party sites (for example, YouTube
        videos you choose to display). We are not responsible for the privacy practices or content
        of those third parties. We encourage you to review their privacy policies.
      </p>

      <h2>16. Changes to This Privacy Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. When we do, we will update the "Last
        updated" date at the top of this page. For material changes, we will take reasonable steps
        to notify you. Your continued use of the Services after changes are posted constitutes
        acceptance of the updated policy.
      </p>

      <h2>17. Contact Us</h2>
      <p>
        If you have any questions, concerns, or requests regarding this Privacy Policy or our
        handling of your personal information, please contact us:
      </p>
      <ul>
        <li>
          <strong>Email:</strong>{' '}
          <a href='mailto:admin@shaykhrahmatalamjan.com'>admin@shaykhrahmatalamjan.com</a>
        </li>
        <li>
          <strong>Alkhairia app users:</strong>{' '}
          <Link to={PublicRoutes.AppSupport}>salathub.alkhairia.org/support</Link>
        </li>
        <li>
          <strong>SalatHub account holders:</strong> Through the Support page in your SalatHub
          account.
        </li>
      </ul>
    </LegalLayout>
  );
}
