import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import { Button, ErrorBox, PasswordStrengthMeter, buttonVariants } from '@/components/ui';
import { AuthField, AuthLayout } from '@/components/common';
import { AutoRedirectNotice } from '@/components/auto-redirect-notice';
import { AppRoutes, AuthRoutes } from '@/constants';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { updateUserPassword } from '@/lib/supabase';
import { resetPasswordSchema, type ResetPasswordData } from '@/lib/zod';

/** Supabase reports a used or expired link in the URL fragment. */
const linkFailed = () => new URLSearchParams(window.location.hash.slice(1)).has('error');

export default function ResetPassword({ hasSession }: { hasSession: boolean }) {
  const [hasLinkError] = useState(linkFailed);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
  } = useForm<ResetPasswordData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const password = useWatch({ control, name: 'password' });

  const onSubmit = async (data: ResetPasswordData) => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      await updateUserPassword(data.password);
      setIsSuccess(true);
    } catch (err) {
      setErrorMessage(
        getAuthErrorMessage(
          err,
          'We couldn’t reset your password. Your link may have expired — request a new one.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = () => setErrorMessage('');

  if (!isSuccess && (hasLinkError || !hasSession)) {
    return (
      <AuthLayout
        title='This link has expired'
        description='Reset links work once and only for a limited time. Request a new one to choose your password.'
      >
        <Link
          to={AuthRoutes.ForgotPassword}
          className={buttonVariants({ className: 'h-11 w-full' })}
        >
          Send a new link
        </Link>
        {!hasSession && (
          <p className='text-center text-sm'>
            Remember your password?{' '}
            <Link to={AuthRoutes.Login} className='underline underline-offset-4'>
              Sign in
            </Link>
          </p>
        )}
      </AuthLayout>
    );
  }

  if (isSuccess) {
    return (
      <AuthLayout title='Password updated'>
        <AutoRedirectNotice
          to={AppRoutes.Home}
          delaySeconds={5}
          message='Your password has been reset successfully.'
          buttonLabel='Go to Home'
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title='Choose a new password'>
      {errorMessage && <ErrorBox message={errorMessage} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className='grid gap-4'>
        <AuthField
          id='password'
          label='New password'
          type='password'
          autoComplete='new-password'
          hint='At least 8 characters'
          error={errors.password?.message}
          {...register('password', { onChange: handleInputChange })}
        />
        {password && <PasswordStrengthMeter password={password} />}
        <AuthField
          id='confirmPassword'
          label='Confirm new password'
          type='password'
          autoComplete='new-password'
          error={errors.confirmPassword?.message}
          {...register('confirmPassword', { onChange: handleInputChange })}
        />
        <Button type='submit' loading={isLoading} className='mt-2 h-11'>
          {isLoading ? 'Saving password...' : 'Save new password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
