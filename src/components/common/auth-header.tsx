import { Link } from 'react-router';
// Direct imports, not barrels: the legal pages using this are pre-rendered in Node and the ui barrel pulls in Leaflet.
import { buttonVariants } from '@/components/ui/button-variants';
import { Logo } from '@/components/common/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { AuthRoutes, PublicRoutes } from '@/constants/routes';

export function AuthHeader() {
  return (
    <header className='border-b'>
      <div className='mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6'>
        <Link to={PublicRoutes.Landing}>
          <Logo />
        </Link>
        <nav className='flex items-center gap-2'>
          <Link to={AuthRoutes.Register} className={buttonVariants()}>
            Get started
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
