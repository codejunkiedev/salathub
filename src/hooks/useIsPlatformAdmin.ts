import { useAuthStore } from '@/store';

/** Whether this person on our team has full access, rather than support only. */
export const useIsPlatformAdmin = () => useAuthStore(s => s.platformRole === 'admin');
