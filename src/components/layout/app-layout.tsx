import { Outlet } from 'react-router';
import ConsoleShell from './console-shell';
import Sidebar from './sidebar';
import VerificationBanner from './verification-banner';
import TrialBanner from './trial-banner';

/** Layout for the masjid console's signed-in pages. */
export default function AppLayout() {
  return (
    <ConsoleShell renderSidebar={props => <Sidebar {...props} />}>
      <VerificationBanner />
      <TrialBanner />
      <Outlet />
    </ConsoleShell>
  );
}
