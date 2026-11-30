import { lazyWithReload } from '@/lib/lazy';

export const Login = lazyWithReload(() => import('./login'));
export const Register = lazyWithReload(() => import('./register'));
export const ForgotPassword = lazyWithReload(() => import('./forgot-password'));
export const ResetPassword = lazyWithReload(() => import('./reset-password'));
export const LoginWithCode = lazyWithReload(() => import('./login-with-code'));
