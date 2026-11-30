import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router';
import { Button, ErrorBox } from '@/components/ui';
import { AuthField, AuthLayout, EmailSentNotice } from '@/components/common';
import { AuthRoutes } from '@/constants';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { resetPasswordForEmail } from '@/lib/supabase';
import { forgotPasswordSchema, type ForgotPasswordData } from '@/lib/zod';
import type { AuthLocationState } from '@/types';

const RESEND_COOLDOWN_SECONDS = 60;

export default function ForgotPassword() {
  const state = useLocation().state as AuthLocationState | null;
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [sentTo, setSentTo] = useState<string>('');
  const [cooldown, setCooldown] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ForgotPasswordData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: state?.email ?? '' },
  });
  const email = useWatch({ control, name: 'email' });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const sendLink = async ({ email }: ForgotPasswordData) => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      await resetPasswordForEmail(email);
      setSentTo(email);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setErrorMessage(
        getAuthErrorMessage(err, 'We couldn’t send the reset link. Please try again.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const changeEmail = () => {
    setSentTo('');
    setErrorMessage('');
  };

  return (
    <AuthLayout
      title={sentTo ? 'Check your email' : 'Forgot your password?'}
      description={
        sentTo ? undefined : 'Enter your email and we’ll send you a link to choose a new one.'
      }
    >
      {errorMessage && <ErrorBox message={errorMessage} />}
      {sentTo ? (
        <>
          <EmailSentNotice
            intro='If an account exists, we’ve sent a reset link to'
            email={sentTo}
            help='It can take a few minutes. Not there? Check your spam folder.'
          />
          <div className='grid gap-2'>
            <Button
              variant='outline'
              className='h-11'
              loading={isLoading}
              disabled={isLoading || cooldown > 0}
              onClick={() => sendLink({ email: sentTo })}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend link'}
            </Button>
            <Button variant='ghost' className='h-11' onClick={changeEmail}>
              Use a different email
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={handleSubmit(sendLink)} noValidate className='grid gap-4'>
          <AuthField
            id='email'
            label='Email'
            type='email'
            autoComplete='username'
            placeholder='name@example.com'
            error={errors.email?.message}
            {...register('email', { onChange: () => setErrorMessage('') })}
          />
          <Button type='submit' loading={isLoading} className='mt-2 h-11'>
            {isLoading ? 'Sending link...' : 'Send reset link'}
          </Button>
        </form>
      )}
      <p className='text-center text-sm'>
        Remember your password?{' '}
        <Link
          to={AuthRoutes.Login}
          state={{ ...state, email: sentTo || email }}
          className='underline underline-offset-4 hover:text-primary'
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
