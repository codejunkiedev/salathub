import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import Header from './header';
import type { SidebarProps } from './sidebar-nav';

interface ConsoleShellProps {
  /** Drawn twice: beside the page, and in the phone drawer. */
  renderSidebar: (props: SidebarProps) => ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
}

/** Sidebar, header and scrolling page area, shared by the masjid console and the platform area. */
export default function ConsoleShell({
  renderSidebar,
  headerActions,
  children,
}: ConsoleShellProps) {
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setShowMobileSidebar(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showMobileSidebar) {
        setShowMobileSidebar(false);
      }
    };

    document.addEventListener('keydown', handleEscKey);
    return () => document.removeEventListener('keydown', handleEscKey);
  }, [showMobileSidebar]);

  useEffect(() => {
    if (showMobileSidebar) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [showMobileSidebar]);

  // The page scrolls inside main, which the window-level ScrollToTop can't reach.
  useEffect(() => {
    if (navigationType !== 'POP') mainRef.current?.scrollTo(0, 0);
  }, [pathname, navigationType]);

  const toggleMobileSidebar = useCallback(() => {
    setShowMobileSidebar(prev => !prev);
  }, []);

  return (
    <div className='flex h-screen bg-background'>
      {/* Desktop sidebar */}
      <div className='hidden md:block relative z-10'>{renderSidebar({})}</div>

      {/* Mobile sidebar with overlay */}
      {showMobileSidebar && (
        <div
          className='md:hidden fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity duration-300'
          onClick={toggleMobileSidebar}
          aria-hidden='true'
        />
      )}

      <div
        className='md:hidden fixed inset-y-0 left-0 z-50 max-w-[280px] w-[80%] transform transition-all duration-300 ease-in-out shadow-xl'
        style={{
          transform: showMobileSidebar ? 'translateX(0)' : 'translateX(-100%)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {renderSidebar({ onClose: toggleMobileSidebar, isMobile: true })}
      </div>

      <div className='flex flex-col flex-1 overflow-hidden'>
        <Header onMenuClick={toggleMobileSidebar} isScrolled={isScrolled} actions={headerActions} />

        <main
          ref={mainRef}
          onScroll={e => setIsScrolled(e.currentTarget.scrollTop > 10)}
          className='flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-background transition-all duration-300'
        >
          <div className='max-w-7xl mx-auto'>{children}</div>
        </main>
      </div>
    </div>
  );
}
