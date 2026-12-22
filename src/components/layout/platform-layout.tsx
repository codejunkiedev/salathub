import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { LogOut } from 'lucide-react';
import { Button, buttonVariants, ThemeToggle } from '@/components/ui';
import { Logo } from '@/components/common/logo';
import { SignOutModal } from '@/components/modals';
import { AppRoutes, PlatformRoutes } from '@/constants';
import { useAuthStore } from '@/store';
import { cn } from '@/utils';

const NAV_ITEMS = [
  { label: 'Review queue', path: PlatformRoutes.Queue, end: true },
  { label: 'Masjids', path: PlatformRoutes.Masjids, end: false },
  { label: 'Reports', path: PlatformRoutes.Reports, end: true },
  { label: 'Support', path: PlatformRoutes.Support, end: false },
];

/** The SalatHub team's own area. Masjid users never reach it. */
export default function PlatformLayout() {
  const masjidId = useAuthStore(s => s.masjidId);
  const [showSignOut, setShowSignOut] = useState(false);

  return (
    <div className='min-h-screen bg-background'>
      <header className='sticky top-0 z-30 border-b bg-background'>
        <div className='max-w-7xl mx-auto flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3'>
          <h1 className='flex items-center gap-2.5'>
            <Logo />
            <span className='rounded-full bg-gold-pale px-2.5 py-0.5 text-xs font-semibold text-on-gold'>
              Platform
            </span>
          </h1>
          <nav className='flex flex-wrap gap-1'>
            {NAV_ITEMS.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 py-1.5 text-sm transition-colors',
                    isActive
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className='ml-auto flex items-center gap-2'>
            {masjidId && (
              <NavLink
                to={AppRoutes.Home}
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                Masjid console
              </NavLink>
            )}
            <ThemeToggle />
            <Button
              variant='ghost'
              size='icon'
              aria-label='Sign out'
              onClick={() => setShowSignOut(true)}
            >
              <LogOut className='h-4 w-4' />
            </Button>
          </div>
        </div>
      </header>
      <main className='max-w-7xl mx-auto p-4 md:p-6 lg:p-8'>
        <Outlet />
      </main>
      <SignOutModal isOpen={showSignOut} onClose={() => setShowSignOut(false)} />
    </div>
  );
}
