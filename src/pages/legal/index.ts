import { lazyWithReload } from '@/lib/lazy';

export const PrivacyPolicy = lazyWithReload(() => import('./privacy-policy'));
export const TermsConditions = lazyWithReload(() => import('./terms-conditions'));
export const RefundPolicy = lazyWithReload(() => import('./refund-policy'));
export const AppSupport = lazyWithReload(() => import('./app-support'));
export const DeleteData = lazyWithReload(() => import('./delete-data'));
