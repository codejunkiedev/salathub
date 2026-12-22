import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/components/common/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { PublicRoutes } from '@/constants/routes';

interface AuthLayoutProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

/** Faint eight-point-star lattice that fades out towards the edges. */
function StarPattern() {
  const id = useId();

  return (
    <svg
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 -z-10 size-full fill-none stroke-brand/20 [mask-image:radial-gradient(circle_at_center,black_20%,transparent_85%)] dark:stroke-gold-soft/20'
    >
      <defs>
        <pattern id={id} width='80' height='80' patternUnits='userSpaceOnUse'>
          <path d='M20 20h40v40H20zM40 11.7 68.3 40 40 68.3 11.7 40zM0 40h11.7M68.3 40H80M40 0v11.7M40 68.3V80' />
        </pattern>
      </defs>
      <rect width='100%' height='100%' fill={`url(#${id})`} stroke='none' />
    </svg>
  );
}

/** Shared frame for the sign-in, sign-up, password and screen-code pages. */
export function AuthLayout({ title, description, children }: AuthLayoutProps) {
  return (
    <div className='relative isolate flex min-h-dvh flex-col overflow-hidden bg-background'>
      <StarPattern />

      <header className='flex items-center justify-between gap-3 px-4 py-4 sm:px-8'>
        <Link to={PublicRoutes.Landing}>
          <Logo />
        </Link>
        <ThemeToggle />
      </header>

      <main className='flex flex-1 flex-col items-center justify-center px-4 py-8'>
        <div className='w-full max-w-md space-y-6 rounded-2xl border bg-card p-6 sm:p-9'>
          <div className='space-y-2 text-center'>
            <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
            {description && (
              <p className='text-sm text-balance text-muted-foreground'>{description}</p>
            )}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
