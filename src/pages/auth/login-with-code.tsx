import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { Button, ErrorBox } from '@/components/ui';
import { AuthField, AuthLayout } from '@/components/common';
import { AuthRoutes } from '@/constants';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { getDisplaySession } from '@/lib/supabase';
import { loginWithCodeSchema, type LoginWithCodeData } from '@/lib/zod';
import { useDisplayStore } from '@/store';

/** Codes are lowercase; TV and tablet keyboards capitalize and add spaces. */
const normalizeCode = (code: string) => code.replace(/\s+/g, '').toLowerCase();

export default function LoginWithCode() {
  const [searchParams] = useSearchParams();
  const linkCode = normalizeCode(searchParams.get('code') ?? '');
  const [isAutoConnecting, setIsAutoConnecting] = useState<boolean>(!!linkCode);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const hasAutoLoginAttempted = useRef(false);

  const { setLoggedIn, setMasjidProfile, setDisplayScreen } = useDisplayStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginWithCodeData>({
    resolver: zodResolver(loginWithCodeSchema),
    defaultValues: { code: linkCode },
  });

  const loginWithCode = useCallback(
    async (input: string) => {
      try {
        setIsLoading(true);
        setErrorMessage('');

        // The code is the display's only credential, so it is exchanged for the
        // screen server-side — `display_screens` is not readable by anon.
        const session = await getDisplaySession(normalizeCode(input));

        if (!session) {
          setErrorMessage('No screen matches that code. Check it and try again.');
          return;
        }

        setDisplayScreen(session.screen);
        setMasjidProfile(session.masjid_profile);
        setLoggedIn(true);
      } catch (err) {
        console.error('Error during login with code:', err);
        setErrorMessage(
          getAuthErrorMessage(err, 'We couldn’t connect this screen. Please try again.')
        );
      } finally {
        setIsLoading(false);
        setIsAutoConnecting(false);
      }
    },
    [setLoggedIn, setMasjidProfile, setDisplayScreen]
  );

  useEffect(() => {
    if (linkCode && !hasAutoLoginAttempted.current) {
      hasAutoLoginAttempted.current = true;
      loginWithCode(linkCode);
    }
  }, [linkCode, loginWithCode]);

  if (isAutoConnecting) {
    return (
      <AuthLayout title='Connecting your screen…'>
        <div role='status' className='flex justify-center'>
          <Loader2 className='size-8 animate-spin text-emerald-600' aria-hidden='true' />
          <span className='sr-only'>Connecting</span>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title='Connect a screen'
      description='Enter this screen’s code to start showing your masjid’s display.'
    >
      {errorMessage && <ErrorBox message={errorMessage} />}
      <form
        onSubmit={handleSubmit(data => loginWithCode(data.code))}
        noValidate
        className='grid gap-4'
      >
        <AuthField
          id='code'
          label='Screen code'
          autoFocus
          autoComplete='off'
          autoCapitalize='none'
          autoCorrect='off'
          spellCheck={false}
          className='h-16 text-center font-mono text-2xl tracking-[0.3em] md:text-2xl'
          hint='Find this under Screens in your admin console.'
          error={errors.code?.message}
          {...register('code', {
            onChange: () => setErrorMessage(''),
          })}
        />
        <Button type='submit' loading={isLoading} className='mt-2 h-12 text-base'>
          {isLoading ? 'Connecting...' : 'Connect'}
        </Button>
      </form>
      <p className='text-center text-sm'>
        Managing a masjid?{' '}
        <Link to={AuthRoutes.Login} className='underline underline-offset-4 hover:text-primary'>
          Sign in with email
        </Link>
      </p>
    </AuthLayout>
  );
}
