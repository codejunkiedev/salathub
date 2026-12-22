import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button, ErrorBox, PasswordStrengthMeter } from '@/components/ui';
import { AuthField, AuthLayout, AuthLegalLinks, EmailSentNotice } from '@/components/common';
import { AuthRoutes } from '@/constants';
import { getAuthErrorMessage, isEmailTakenError } from '@/lib/auth-errors';
import { signUpWithEmail } from '@/lib/supabase';
import { registerFormSchema, type RegisterFormData } from '@/lib/zod';
import type { AuthLocationState } from '@/types';

export default function Register() {
  const state = useLocation().state as AuthLocationState | null;
  const [searchParams] = useSearchParams();
  const wantsPro = searchParams.get('plan') === 'pro';
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [emailTaken, setEmailTaken] = useState<boolean>(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string>('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { email: state?.email ?? '', password: '' },
  });
  const [email, password] = useWatch({ control, name: ['email', 'password'] });
  const linkState: AuthLocationState = { ...state, email };

  const clearError = () => {
    setErrorMessage('');
    setEmailTaken(false);
  };

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsLoading(true);
      clearError();
      const { session } = await signUpWithEmail(data.email, data.password);
      if (session) {
        // Still loading: the router leaves this page once the account has loaded.
        toast.success('Account created');
      } else {
        setConfirmationEmail(data.email);
        setIsLoading(false);
      }
    } catch (err) {
      setErrorMessage(
        getAuthErrorMessage(err, 'We couldn’t create your account. Please try again.')
      );
      setEmailTaken(isEmailTakenError(err));
      setIsLoading(false);
    }
  };

  const signInLink = (
    <Link to={AuthRoutes.Login} state={linkState} className='underline underline-offset-4'>
      Sign in
    </Link>
  );

  if (confirmationEmail) {
    return (
      <AuthLayout title='Check your email'>
        <EmailSentNotice
          intro='We’ve sent a confirmation link to'
          email={confirmationEmail}
          help='Open it to finish creating your account. Not there? Check your spam folder.'
        />
        <p className='text-center text-sm'>Already confirmed? {signInLink}</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title='Register your masjid'
      description={
        wantsPro
          ? 'Create your account, then set up your masjid. Pro is free for the first 30 days, with no card needed. Upgrade from Billing to keep it.'
          : 'Create your account, then set up your masjid.'
      }
    >
      {errorMessage && (
        <ErrorBox
          message={
            <>
              {errorMessage} {emailTaken && <>{signInLink} instead.</>}
            </>
          }
        />
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className='grid gap-4'>
        <AuthField
          id='email'
          label='Email'
          type='email'
          autoComplete='username'
          placeholder='name@example.com'
          error={errors.email?.message}
          {...register('email', { onChange: clearError })}
        />
        <AuthField
          id='password'
          label='Password'
          type='password'
          autoComplete='new-password'
          hint='At least 8 characters'
          error={errors.password?.message}
          {...register('password', { onChange: clearError })}
        />
        {password && <PasswordStrengthMeter password={password} />}
        <Button type='submit' loading={isLoading} className='mt-2 h-11'>
          {isLoading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
      <p className='text-center text-sm'>Already have an account? {signInLink}</p>
      <AuthLegalLinks />
    </AuthLayout>
  );
}
