import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tv } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { toast } from 'sonner';
import { Button, ErrorBox, buttonVariants } from '@/components/ui';
import { AuthField, AuthLayout } from '@/components/common';
import { AuthRoutes } from '@/constants';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { signInWithEmail } from '@/lib/supabase';
import { loginFormSchema, type LoginFormData } from '@/lib/zod';
import type { AuthLocationState } from '@/types';

export default function Login() {
  const state = useLocation().state as AuthLocationState | null;
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: state?.email ?? '', password: '' },
  });
  const email = useWatch({ control, name: 'email' });
  const linkState: AuthLocationState = { ...state, email };

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      await signInWithEmail(data.email, data.password);
      // Still loading: the router leaves this page once the account has loaded.
      toast.success('Signed in');
    } catch (err) {
      setErrorMessage(getAuthErrorMessage(err, 'We couldn’t sign you in. Please try again.'));
      setIsLoading(false);
    }
  };

  const handleInputChange = () => setErrorMessage('');

  return (
    <AuthLayout title='Welcome back' description='Sign in to manage your masjid’s screens.'>
      {errorMessage && <ErrorBox message={errorMessage} />}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className='grid gap-4'>
        <AuthField
          id='email'
          label='Email'
          type='email'
          autoComplete='username'
          placeholder='name@example.com'
          error={errors.email?.message}
          {...register('email', { onChange: handleInputChange })}
        />
        <AuthField
          id='password'
          label='Password'
          type='password'
          autoComplete='current-password'
          error={errors.password?.message}
          labelAction={
            <Link
              to={AuthRoutes.ForgotPassword}
              state={linkState}
              className='text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'
            >
              Forgot password?
            </Link>
          }
          {...register('password', { onChange: handleInputChange })}
        />
        <Button type='submit' loading={isLoading} className='mt-2 h-11'>
          {isLoading ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <p className='text-center text-sm'>
        New to SalatHub?{' '}
        <Link
          to={AuthRoutes.Register}
          state={linkState}
          className='underline underline-offset-4 hover:text-primary'
        >
          Create an account
        </Link>
      </p>

      <div className='border-t pt-6'>
        <Link
          to={AuthRoutes.LoginWithCode}
          className={buttonVariants({ variant: 'outline', className: 'h-11 w-full' })}
        >
          <Tv /> Connect a screen
        </Link>
      </div>
    </AuthLayout>
  );
}
