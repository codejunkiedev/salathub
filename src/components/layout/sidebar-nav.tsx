import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router';
import { ChevronLeft, X } from 'lucide-react';
import { ProBadge, UnseenCount } from '@/components/common';
import { Button } from '@/components/ui';
import { cn } from '@/utils';
import { useSidebarState } from '@/hooks';

export interface SidebarNavItem {
  label: string;
  path: string;
  icon: ReactNode;
  /** Only this exact path is active, not the pages under it. */
  end?: boolean;
  /** Shows a Pro badge, for features the masjid's plan doesn't include. */
  needsPro?: boolean;
  count?: number;
  /** What the count is of, for screen readers. */
  countLabel?: string;
}

export interface SidebarProps {
  onClose?: () => void;
  isMobile?: boolean;
}

interface SidebarNavProps extends SidebarProps {
  items: SidebarNavItem[];
  /** Shown next to the SalatHub name. */
  tag?: ReactNode;
}

/** The collapsible sidebar used by both the masjid console and the platform area. */
export default function SidebarNav({ items, tag, onClose, isMobile = false }: SidebarNavProps) {
  const [collapsed, toggleSidebar] = useSidebarState(false);
  const { pathname } = useLocation();

  const isNavItemActive = ({ path, end }: SidebarNavItem) =>
    pathname === path || (!end && pathname.startsWith(path + '/'));

  return (
    <div className='relative h-screen flex overflow-hidden'>
      {/* Main Sidebar */}
      <aside
        className={cn(
          'h-full bg-brand text-white dark:bg-brand-deep transition-width duration-300 ease-in-out flex flex-col border-r border-white/10 z-10 overflow-hidden',
          collapsed && !isMobile ? 'w-16' : 'w-64'
        )}
      >
        {/* Header */}
        <div className='p-4 flex items-center justify-between border-b border-white/15'>
          <div
            className={cn(
              'flex items-center',
              collapsed && !isMobile ? 'w-full justify-center cursor-pointer' : ''
            )}
            onClick={collapsed && !isMobile ? toggleSidebar : undefined}
            title={collapsed && !isMobile ? 'Expand Sidebar' : undefined}
          >
            <img
              src='/icons/logo.svg'
              alt=''
              className={cn(
                'w-8 h-8 min-w-[32px] transition-transform duration-200',
                collapsed && !isMobile ? 'hover:scale-110 mx-auto' : ''
              )}
            />
            <div
              className={cn(
                'ml-3 overflow-hidden transition-all duration-300 ease-in-out',
                collapsed && !isMobile ? 'w-0 opacity-0 ml-0' : 'w-auto opacity-100'
              )}
            >
              <div className='flex items-center gap-2'>
                <h1 className='text-xl font-bold tracking-[-0.02em] whitespace-nowrap'>SalatHub</h1>
                {tag}
              </div>
            </div>
          </div>

          {isMobile ? (
            <Button
              variant='ghost'
              size='icon'
              className='text-white hover:bg-white/10 hover:text-white dark:hover:bg-white/10'
              onClick={onClose}
            >
              <X size={20} />
            </Button>
          ) : (
            !collapsed && (
              <Button
                variant='ghost'
                size='icon'
                className='text-white hover:bg-white/10 hover:text-white dark:hover:bg-white/10'
                onClick={toggleSidebar}
                aria-label='Collapse sidebar'
              >
                <ChevronLeft size={18} />
              </Button>
            )
          )}
        </div>

        {/* Navigation */}
        <nav className='flex-1 overflow-y-auto scrollbar-custom py-4'>
          <ul className={cn('space-y-1', collapsed && !isMobile ? 'px-2' : 'px-3')}>
            {items.map(item => {
              const isActive = isNavItemActive(item);

              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    className={cn(
                      'relative flex items-center rounded-md px-3 py-2.5 transition-all',
                      isActive
                        ? 'bg-white/15 text-white'
                        : 'text-[#d5e6e2] hover:bg-white/10 hover:text-white',
                      collapsed && !isMobile ? 'justify-center px-2' : 'space-x-3'
                    )}
                    onClick={isMobile ? onClose : undefined}
                    title={collapsed && !isMobile ? item.label : undefined}
                  >
                    <span
                      className={cn(
                        'transition-transform duration-200 flex-shrink-0',
                        isActive ? 'text-gold-soft scale-110' : '',
                        collapsed && !isMobile && isActive ? 'scale-125' : ''
                      )}
                    >
                      {item.icon}
                    </span>
                    {collapsed && !isMobile && (
                      <UnseenCount
                        count={item.count ?? 0}
                        label={item.countLabel}
                        className='absolute right-0.5 top-0.5'
                      />
                    )}
                    <div
                      className={cn(
                        'flex min-w-0 items-center gap-2 transition-all duration-300 overflow-hidden',
                        collapsed && !isMobile ? 'w-0 opacity-0' : 'flex-1 opacity-100'
                      )}
                    >
                      <span className='font-medium whitespace-nowrap truncate'>{item.label}</span>
                      {item.needsPro && <ProBadge link={false} className='ml-auto shrink-0' />}
                      {(!collapsed || isMobile) && (
                        <UnseenCount
                          count={item.count ?? 0}
                          label={item.countLabel}
                          className='ml-auto'
                        />
                      )}
                    </div>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </div>
  );
}
